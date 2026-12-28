import { crc32 } from "../src/png.js";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  mkdtemp,
  rm,
  readFile,
  writeFile,
  symlink,
  readdir,
  mkdir,
  cp,
} from "node:fs/promises";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import {
  EvidenceStore,
  pngInfo,
  type CaptureMetadata,
} from "../src/evidence.js";
import { PNG } from "./helpers.js";
let root: string, store: EvidenceStore;
const meta = (at = "2026-10-08T12:00:00.000Z"): CaptureMetadata => ({
  ...pngInfo(PNG),
  captured_at: at,
  mode: "display",
  display: 1,
  verification: "display_selected",
  warnings: [],
});
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "evidence-test-"));
  store = new EvidenceStore(root);
});
afterEach(async () => rm(root, { recursive: true, force: true }));
describe("evidence persistence", () => {
  it("saves a PNG/sidecar pair with a verifiable hash and explicit association", async () => {
    const saved = await store.save(PNG, meta(), {
      case_id: "local",
      exchange_id: "exchange-1",
    });
    const got = await store.get(saved.id, true);
    expect(got.data).toEqual(PNG);
    expect(got.integrity).toBe("verified");
    expect(got.association).toBe("caller_supplied_unverified");
    const manifest = JSON.parse(await readFile(saved.manifest_path, "utf8"));
    expect(manifest.context.case_id).toBe("local");
    expect(manifest.sensitive).toBeNull();
    expect((await readdir(root)).some((n) => n.startsWith(".pending"))).toBe(
      false,
    );
  });
  it("detects a changed image instead of returning invalid evidence", async () => {
    const saved = await store.save(PNG, meta());
    const changed = Buffer.from(PNG);
    changed[40] ^= 1;
    await writeFile(saved.path, changed);
    await expect(store.get(saved.id)).rejects.toThrow("no longer matches");
  });
  it("paginates without repeating prior evidence and filters by case", async () => {
    const a = await store.save(PNG, meta(), { case_id: "a" });
    const b = await store.save(PNG, meta("2026-10-08T12:00:01.000Z"), {
      case_id: "b",
    });
    const first = await store.list({ limit: 1 });
    expect(first.items[0].id).toBe(a.id);
    expect(
      (await store.list({ after: first.next_cursor!, limit: 1 })).items[0].id,
    ).toBe(b.id);
    expect((await store.list({ case_id: "a" })).items).toHaveLength(1);
  });
  it("rejects path traversal and symbolic links", async () => {
    await expect(store.get("../private")).rejects.toThrow("evidence ID");
    const saved = await store.save(PNG, meta());
    await rm(saved.path);
    await symlink("/etc/hosts", saved.path);
    await expect(store.get(saved.id)).rejects.toThrow();
  });
  it("never overwrites a requested export path", async () => {
    const path = join(root, "export.png");
    await store.exportCopy(PNG, path);
    await expect(store.exportCopy(PNG, path)).rejects.toThrow();
    expect(await readFile(path)).toEqual(PNG);
    await expect(store.exportCopy(PNG, "/tmp/outside.png")).rejects.toThrow(
      "outside",
    );
  });
  it("rejects partial output", () => {
    expect(() => pngInfo(PNG.subarray(0, 30))).toThrow("complete PNG");
  });
});
it("finds evidence by exchange ID and descriptive context", async () => {
  const saved = await store.save(PNG, meta(), {
    exchange_id: "exchange-1",
    label: "Baseline",
    tags: ["review"],
  });
  await store.save(PNG, meta("2026-10-08T12:00:02.000Z"), {
    exchange_id: "exchange-2",
    label: "Other",
  });
  expect(
    (
      await store.list({ exchange_id: "exchange-1", query: "BASELINE" })
    ).items.map((i) => i.id),
  ).toEqual([saved.id]);
  expect(
    (await store.list({ query: "REVIEW" })).items.map((i) => i.id),
  ).toEqual([saved.id]);
});
it("ignores unrelated directories without returning an invalid cursor", async () => {
  const { mkdir } = await import("node:fs/promises");
  await mkdir(join(root, "unrelated"));
  const saved = await store.save(PNG, meta());
  const page = await store.list({ limit: 1 });
  expect(page.items.map((i) => i.id)).toEqual([saved.id]);
  expect(page.next_cursor).toBeNull();
});
it("rejects exports through a symlink leading outside the evidence root", async () => {
  await symlink(tmpdir(), join(root, "outside"));
  await expect(
    store.exportCopy(PNG, join(root, "outside", "escape.png")),
  ).rejects.toThrow("outside");
});
it("does not create an evidence directory while listing an empty store", async () => {
  const { access } = await import("node:fs/promises");
  const missing = join(root, "missing");
  expect((await new EvidenceStore(missing).list()).items).toEqual([]);
  await expect(access(missing)).rejects.toThrow();
});
it("rejects inconsistent manifests before returning metadata", async () => {
  const saved = await store.save(PNG, meta());
  const manifest = JSON.parse(await readFile(saved.manifest_path, "utf8"));
  manifest.context = { tags: "not-an-array" };
  await writeFile(saved.manifest_path, JSON.stringify(manifest));
  await expect(store.get(saved.id)).rejects.toThrow("malformed");
  const listing = await store.list();
  expect(listing.items).toEqual([]);
  expect(listing.skipped).toEqual([saved.id]);
});
it("hashes multi-chunk evidence without returning the image by default", async () => {
  const large = Buffer.concat([
    PNG.subarray(0, PNG.length - 12),
    ancillaryChunk(),
    PNG.subarray(PNG.length - 12),
  ]);
  const saved = await store.save(large, { ...meta(), ...pngInfo(large) });
  const read = await store.get(saved.id);
  expect(read.data).toBeUndefined();
  expect(read.integrity).toBe("verified");
  expect(read.bytes).toBe(large.length);
  expect(
    (await store.get(saved.id, true, large.length)).data?.equals(large),
  ).toBe(true);
  const limited = await store.get(saved.id, true, large.length - 1);
  expect(limited.data).toBeUndefined();
  expect(limited.integrity).toBe("verified");
  expect(limited.warnings.join(" ")).toContain("Inline image omitted");
});

function ancillaryChunk() {
  const payload = Buffer.alloc(600000, 32),
    type = Buffer.from("tEXt");
  const data = Buffer.concat([type, payload]);
  const result = Buffer.alloc(data.length + 8);
  result.writeUInt32BE(payload.length, 0);
  data.copy(result, 4);
  result.writeUInt32BE(crc32(data), result.length - 4);
  return result;
}

it("reserves compact timestamp folders across concurrent stores without overwriting", async () => {
  const { mkdir } = await import("node:fs/promises");
  const { dirname, basename } = await import("node:path");
  const base = "2026-10-08_12-00-00-000";
  const folder = join(root, "concurrent", "desktop");
  await mkdir(join(folder, base), { recursive: true });
  const items = await Promise.all(
    Array.from({ length: 12 }, () =>
      new EvidenceStore(root).save(PNG, meta(), { case_id: "concurrent" }),
    ),
  );
  expect(new Set(items.map((item) => item.path)).size).toBe(12);
  expect(new Set(items.map((item) => item.id)).size).toBe(12);
  expect(new Set(items.map((item) => basename(dirname(item.path))))).toEqual(
    new Set(Array.from({ length: 12 }, (_, i) => `${base}-${i + 2}`)),
  );
  expect(await readdir(join(folder, base))).toEqual([]);
  for (const item of items)
    expect((await store.get(item.id, true)).data).toEqual(PNG);
  expect((await store.list({ case_id: "concurrent" })).items).toHaveLength(12);
  expect(
    (await readdir(folder)).some((name) => name.startsWith(".pending-")),
  ).toBe(false);
});

it("rejects oversized UTF-8 manifests instead of saving unreadable evidence", async () => {
  // Each warning satisfies the character limit; the combined UTF-8 file exceeds 64 KiB.
  const large = {
    ...meta(),
    warnings: Array.from({ length: 10 }, () => "界".repeat(4000)),
  };
  await expect(store.save(PNG, large)).rejects.toThrow(
    "metadata exceeds 64 KiB",
  );
  expect((await store.list()).items).toEqual([]);
});
it("rejects inconsistent crop provenance and mixed capture identities", async () => {
  await expect(
    store.save(PNG, {
      ...meta(),
      crop: {
        region: { x: 0, y: 0, width: 1, height: 1 },
        source_width: 100,
        source_height: 100,
      },
    }),
  ).rejects.toThrow("Crop dimensions");
  const { WINDOW } = await import("./helpers.js");
  await expect(store.save(PNG, { ...meta(), window: WINDOW })).rejects.toThrow(
    "both a window and a display",
  );
  expect((await store.list()).items).toEqual([]);
});

it("rejects confirmation metadata without the corresponding crop provenance", async () => {
  await expect(
    store.save(PNG, {
      ...meta(),
      selection: {
        method: "user_confirmed_frozen_preview",
        source_sha256: pngInfo(PNG).sha256,
        confirmed_at: new Date().toISOString(),
      },
    }),
  ).rejects.toThrow("requires crop provenance");
  expect((await store.list()).items).toEqual([]);
});

it("isolates unreadable discovery manifests and reports incomplete discovery", async () => {
  const good = await store.save(PNG, meta(), { case_id: "good" });
  for (const [index, data] of [
    "null",
    "{invalid",
    "x".repeat(65537),
  ].entries()) {
    const folder = join(
      root,
      "broken",
      "desktop",
      `2026-10-08_12-00-0${index}-000`,
    );
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, "evidence.json"), data);
  }
  const listed = await store.list();
  expect(listed.items.map((item) => item.id)).toEqual([good.id]);
  expect(listed.discovery_warnings).toHaveLength(3);
  expect(listed.discovery_complete).toBe(false);
  expect((await store.get(good.id)).integrity).toBe("verified");
});
it("never chooses among duplicate evidence IDs and allows recovery without deleting originals", async () => {
  const saved = await store.save(PNG, meta(), { case_id: "original" });
  const copy = join(root, "copied", "desktop", "2026-10-08_12-00-00-000");
  await cp(dirname(saved.path), copy, { recursive: true });
  const listed = await store.list();
  expect(listed.items).toEqual([]);
  expect(listed.ambiguous_ids).toEqual([saved.id]);
  expect(listed.skipped).toEqual([saved.id]);
  await expect(store.get(saved.id)).rejects.toMatchObject({
    code: "AMBIGUOUS_EVIDENCE",
  });
  // Moving the copied folder outside the store is a user decision; removal here is fixture cleanup.
  await rm(copy, { recursive: true });
  expect((await store.get(saved.id)).integrity).toBe("verified");
});

it("writes metadata.json and discovers legacy evidence.json on readback", async () => {
  const saved = await store.save(PNG, meta());
  expect(saved.manifest_path).toBe(join(dirname(saved.path), "metadata.json"));
  const legacy = join(dirname(saved.path), "evidence.json");
  const { rename } = await import("node:fs/promises");
  await rename(saved.manifest_path, legacy);
  expect((await store.get(saved.id)).manifest_path).toBe(legacy);
  expect((await store.list()).items.map((item) => item.id)).toContain(saved.id);
});
it("combines accent-insensitive library searches with app and mask filters", async () => {
  const { WINDOW } = await import("./helpers.js");
  const { display, ...base } = meta();
  const app = "Edição";
  const recorded = await store.save(
    PNG,
    {
      ...base,
      mode: "window",
      window: { ...WINDOW, app },
      verification: "window_identity_and_bounds",
    },
    { case_id: "São Paulo", label: "Prévia" },
  );
  await store.save(PNG, meta(), { label: "Prévia" });
  for (const query of ["edicao", "PREVIA", "sao paulo"]) {
    const page = await store.list({
      query,
      app_name: "EDIÇÃO",
      redacted: false,
    });
    expect(page.items).toMatchObject([
      { id: recorded.id, app_name: app, redacted: false },
    ]);
  }
  expect((await store.list({ app_name: "Edi" })).items).toEqual([]);
  expect((await store.list({ redacted: true })).items).toEqual([]);
});

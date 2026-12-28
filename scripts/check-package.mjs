// Exercise the distribution in isolation. No desktop capture or registry access.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const pkg = JSON.parse(await readFile("package.json", "utf8"));
const lock = JSON.parse(await readFile("package-lock.json", "utf8"));
assert.equal(lock.version, pkg.version);
assert.equal(lock.packages[""].version, pkg.version);
assert.ok(
  (await readFile("CHANGELOG.md", "utf8")).startsWith(
    "# Changelog\n\n## " + pkg.version + "\n",
  ),
);
const root = await mkdtemp(join(tmpdir(), "screenshot-package-"));
try {
  const [packed] = JSON.parse(
    execFileSync(
      "npm",
      [
        "pack",
        "--json",
        "--offline",
        "--ignore-scripts",
        "--pack-destination",
        root,
      ],
      { encoding: "utf8", timeout: 30000 },
    ),
  );
  const expected = [
    "LICENSE",
    "README.md",
    "CHANGELOG.md",
    "package.json",
    "skills/mcp-screenshot/SKILL.md",
    "scripts/install-skill.mjs",
    "assets/logo.png",
    "docs/github-actions.yml",
    "dist/index.js",
    "dist/native/windows.swift",
  ];
  if (process.platform === "darwin") expected.push("dist/native/windows");
  assert.deepEqual(packed.files.map((f) => f.path).sort(), expected.sort());
  const archive = join(root, packed.filename);
  execFileSync("tar", ["-xzf", archive, "-C", root]);
  const entry = join(root, "package", "dist", "index.js");
  const env = {
    HOME: root,
    PATH: process.env.PATH,
    MCP_SCREENSHOT_DIR: join(root, "library"),
  };
  const install = (...args) =>
    execFileSync(
      process.execPath,
      [
        join(root, "package", "scripts", "install-skill.mjs"),
        "--codex",
        "--claude",
        ...args,
      ],
      {
        cwd: root,
        env: {
          ...env,
          CODEX_HOME: join(root, "codex"),
          CLAUDE_CONFIG_DIR: join(root, "claude"),
        },
        stdio: "pipe",
      },
    );
  install();
  install("--check");
  const installed = join(root, "codex", "skills", "mcp-screenshot", "SKILL.md");
  await writeFile(installed, "custom");
  assert.throws(() => install("--check"));
  assert.throws(() => install());
  assert.equal(await readFile(installed, "utf8"), "custom");
  install("--update");
  install("--check");
  assert.deepEqual(
    await readFile(installed),
    await readFile("skills/mcp-screenshot/SKILL.md"),
  );
  const command = (...args) =>
    execFileSync(process.execPath, [entry, ...args], {
      cwd: root,
      env,
      encoding: "utf8",
      timeout: 10000,
    }).trim();
  assert.equal(command("--version"), pkg.version);
  assert.match(command("--help"), /--doctor/);
  if (process.platform === "darwin") {
    const doctor = JSON.parse(command("--doctor"));
    assert.equal(doctor.version, pkg.version);
    if (process.argv.includes("--save")) {
      const head = execFileSync("git", ["rev-parse", "HEAD"], {
        encoding: "utf8",
      }).trim();
      assert.equal(
        doctor.build.revision,
        head,
        "Rebuild from the committed release before saving",
      );
    }
    assert.equal(doctor.evidence_directory, env.MCP_SCREENSHOT_DIR);
  }
  const client = new Client({ name: "package-check", version: pkg.version });
  try {
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: [entry],
        cwd: root,
        env,
      }),
    );
    const call = async (name, args = {}) => {
      const result = await client.callTool({ name, arguments: args });
      assert.ok(!result.isError, JSON.stringify(result.content[0]));
      return JSON.parse(result.content[0].text);
    };
    assert.equal(client.getServerVersion().version, pkg.version);
    assert.equal((await client.listTools()).tools.length, 17);
    const guide = await call("get_capture_guide");
    assert.equal(guide.version, 1);
    assert.deepEqual((await call("list_evidence")).items, []);
    // Legacy flat layout, before metadata.json or sensitivity classification.
    const id = "2026-01-01T00-00-00-000Z_12345678-1234-4321-8123-123456789abc";
    const folder = join(env.MCP_SCREENSHOT_DIR, id);
    await mkdir(folder, { recursive: true });
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGP4DwQACfsD/fteaysAAAAASUVORK5CYII=",
      "base64",
    );
    const metadata = JSON.stringify({
      schema_version: 1,
      id,
      context: { label: "Prévia antiga" },
      captured_at: "2026-01-01T00:00:00.000Z",
      mode: "display",
      display: 1,
      verification: "display_selected",
      width: 1,
      height: 1,
      bytes: png.length,
      sha256: digest(png),
      association: "none",
      image: "screenshot.png",
      warnings: [],
    });
    await writeFile(join(folder, "screenshot.png"), png);
    await writeFile(join(folder, "evidence.json"), metadata);
    const listing = await call("list_evidence", {
      query: "previa",
      redacted: false,
    });
    assert.deepEqual(
      listing.items.map((item) => item.id),
      [id],
    );
    const item = await call("get_evidence", { id });
    assert.equal(item.integrity, "verified");
    assert.equal(item.sensitive, null);
    await call("review_evidence", {
      id,
      expected_revision: 0,
      status: "accepted",
      reviewer: "Fixture",
      note: "Legacy record",
    });
    const bundle = await call("export_evidence", { ids: [id] });
    const checksums = await readFile(bundle.checksums_path);
    assert.equal(digest(checksums), bundle.sha256sums_sha256);
    for (const line of checksums.toString().trim().split("\n")) {
      const [sha, path] = line.split("  ");
      assert.equal(digest(await readFile(join(bundle.path, path))), sha);
    }
    assert.deepEqual(
      await readFile(join(bundle.path, "evidence", id, "screenshot.png")),
      png,
    );
    assert.equal(
      await readFile(join(folder, "evidence.json"), "utf8"),
      metadata,
    );
    assert.deepEqual(await readFile(join(folder, "screenshot.png")), png);
  } finally {
    await client.close();
  }
  const bytes = await readFile(archive);
  const sha256 = digest(bytes);
  if (process.argv.includes("--save")) {
    assert.equal(process.platform, "darwin", "Build release archives on macOS");
    const out = join("artifacts", "v" + pkg.version);
    await mkdir(out, { recursive: true });
    await writeFile(join(out, packed.filename), bytes, { flag: "wx" });
    await writeFile(
      join(out, packed.filename + ".sha256"),
      sha256 + "  " + packed.filename + "\n",
      { flag: "wx" },
    );
  }
  console.log("Verified offline package", packed.filename, sha256);
} finally {
  await rm(root, { recursive: true, force: true });
}

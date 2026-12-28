import {
  mkdir,
  readFile,
  writeFile,
  rename,
  rm,
  lstat,
} from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

const flags = new Set(process.argv.slice(2));
const clients = {
  "--codex": process.env.CODEX_HOME || join(homedir(), ".codex"),
  "--claude": process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"),
};
const targets = Object.keys(clients).filter((key) => flags.has(key));
if (
  !targets.length ||
  [...flags].some(
    (key) =>
      !Object.hasOwn(clients, key) && !["--check", "--update"].includes(key),
  ) ||
  (flags.has("--check") && flags.has("--update"))
) {
  console.error(
    "Usage: node scripts/install-skill.mjs [--codex] [--claude] [--check | --update]",
  );
  process.exit(2);
}
const source = await readFile(
  new URL("../skills/mcp-screenshot/SKILL.md", import.meta.url),
);
for (const key of targets) {
  const folder = join(clients[key], "skills", "mcp-screenshot");
  const file = join(folder, "SKILL.md");
  const stat = await lstat(file).catch((error) => {
    if (error.code !== "ENOENT") throw error;
  });
  if (stat && !stat.isFile()) throw Error("Expected a regular file at " + file);
  const previous = stat ? await readFile(file) : undefined;
  if (previous?.equals(source)) {
    console.log("Current", file);
    continue;
  }
  if (flags.has("--check") || (stat && !flags.has("--update"))) {
    console.error(
      stat ? "Different skill, review before using --update" : "Missing",
      file,
    );
    process.exitCode = 1;
    continue;
  }
  await mkdir(folder, { recursive: true });
  if (!stat) await writeFile(file, source, { flag: "wx", mode: 0o600 });
  else {
    const backup = file + "." + randomUUID() + ".bak";
    const temp = file + "." + randomUUID() + ".tmp";
    await writeFile(backup, previous, { flag: "wx", mode: 0o600 });
    console.log("Backup", backup);
    try {
      await writeFile(temp, source, { flag: "wx", mode: 0o600 });
      await rename(temp, file);
    } finally {
      await rm(temp, { force: true });
    }
  }
  console.log("Installed", file);
}

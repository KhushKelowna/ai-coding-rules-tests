/** Paths in this repo, and reading what is saved in it. */
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SessionSchema, type Session } from "../src/lib/session.ts";

export const at = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));

export async function readFolder(dir: string): Promise<Record<string, string>> {
  const files: Record<string, string> = {};
  for (const entry of await readdir(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    files[path.slice(dir.length + 1)] = await readFile(path, "utf8");
  }
  return files;
}

export async function readSessions(folder = "sessions"): Promise<Session[]> {
  const files = await readFolder(at(folder));
  return Object.entries(files).filter(([name]) => name.endsWith(".json")).sort(([a], [b]) => a.localeCompare(b)).map(([name, text]) => {
    try {
      return SessionSchema.parse(JSON.parse(text));
    } catch (cause) {
      throw new Error(`${folder}/${name} is not a session`, { cause });
    }
  });
}

/** The text of the named rule files. `none` has no file. */
export async function readRules(names: readonly string[]): Promise<Record<string, string | null>> {
  return Object.fromEntries(await Promise.all(names.map(async (name) => [name, name === "none" ? null : await readFile(at(`rules/${name}.md`), "utf8")] as const)));
}

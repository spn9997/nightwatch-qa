import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync, appendFileSync } from "node:fs";
import { dirname, join } from "node:path";

export function atomicWriteJson(file, data) {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, JSON.stringify(data, null, 2) + "\n");
  renameSync(tmp, file);
}

export function loadState(file) {
  if (!existsSync(file)) return { startedAt: null, completed: {}, cycles: 0 };
  return JSON.parse(readFileSync(file, "utf8"));
}

export function saveState(file, state) { atomicWriteJson(file, state); }

export function appendLog(dir, entry) {
  mkdirSync(dir, { recursive: true });
  const day = new Date().toISOString().slice(0, 10);
  const file = join(dir, `nightshift-${day}.jsonl`);
  appendFileSync(file, JSON.stringify({ ts: new Date().toISOString(), ...entry }) + "\n");
  return file;
}

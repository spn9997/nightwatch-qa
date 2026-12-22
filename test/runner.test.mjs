import { test } from "node:test";
import assert from "node:assert";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runCycle } from "../src/runner.mjs";

const config = { jobs: [
  { id: "ok", name: "OK", command: ["node", "-e", "process.exit(0)"], reruns: 2 },
  { id: "bad", name: "Bad", command: ["node", "-e", "process.exit(1)"], reruns: 2 } ] };

test("cycle runs jobs, checkpoints state, writes log + report", () => {
  const dir = mkdtempSync(join(tmpdir(), "nightwatch-"));
  const state = runCycle({ config, workDir: dir });
  assert.equal(state.completed.ok.verdict, "stable-pass");
  assert.equal(state.completed.bad.verdict, "stable-fail");
  const log = readdirSync(join(dir, "runs")).find((f) => f.endsWith(".jsonl"));
  const lines = readFileSync(join(dir, "runs", log), "utf8").trim().split("\n").map(JSON.parse);
  assert.ok(lines.every((l) => l.ts));
  assert.match(readFileSync(join(dir, "runs", "MORNING_REPORT.md"), "utf8"), /Morning report/);
});

test("pull-the-plug: resume skips completed jobs, does not redo them", () => {
  const dir = mkdtempSync(join(tmpdir(), "nightwatch-"));
  runCycle({ config, workDir: dir });
  const before = JSON.parse(readFileSync(join(dir, "state.json"), "utf8"));
  runCycle({ config, workDir: dir });
  const after = JSON.parse(readFileSync(join(dir, "state.json"), "utf8"));
  assert.equal(after.completed.ok.finishedAt, before.completed.ok.finishedAt);
  assert.equal(after.cycles, before.cycles + 1);
});

import { test } from "node:test";
import assert from "node:assert";
import { scout, runJob, triage, morningReport } from "../src/agents.mjs";

test("scout deduplicates jobs", () => {
  const q = scout({ jobs: [{ id: "a" }, { id: "a" }, { id: "b" }] });
  assert.deepEqual(q.map((j) => j.id), ["a", "b"]);
});

test("runner validates reruns and triage classifies stable-pass, stable-fail, flaky", () => {
  for (const reruns of [0, -1, 1.5, "2", false, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => runJob({ command: [process.execPath, "-e", "process.exit(0)"], reruns }),
      { name: "RangeError", message: "reruns must be a positive safe integer" });
  }
  for (const reruns of [undefined, null, 1, 2]) {
    const attempts = runJob({ command: [process.execPath, "-e", "process.exit(0)"], reruns });
    assert.equal(attempts.length, reruns ?? 1);
    assert.ok(attempts.every((a) => a.exitCode === 0));
  }
  assert.equal(triage([{ exitCode: 0 }, { exitCode: 0 }]).verdict, "stable-pass");
  assert.equal(triage([{ exitCode: 1 }, { exitCode: 1 }]).verdict, "stable-fail");
  const f = triage([{ exitCode: 0 }, { exitCode: 1 }, { exitCode: 0 }, { exitCode: 1 }]);
  assert.equal(f.verdict, "flaky");
  assert.equal(f.flakeRate, 0.5);
});

test("morning report lists failures first and counts honestly", () => {
  const state = { cycles: 2, completed: {
    a: { id: "a", name: "A", verdict: "flaky", passes: 2, total: 3, flakeRate: 0.33, finishedAt: "t" },
    b: { id: "b", name: "B", verdict: "stable-pass", passes: 3, total: 3, finishedAt: "t" } } };
  const md = morningReport(state, "2026-12-20T00:00:00Z");
  assert.match(md, /Needs your attention[\s\S]*\*\*A\*\*/);
  assert.match(md, /Jobs finished: 2/);
});

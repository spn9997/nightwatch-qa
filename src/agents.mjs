import { spawnSync } from "node:child_process";

// Agent 1 - Scout: turns config into a deduplicated job queue.
export function scout(config) {
  const seen = new Set();
  return config.jobs.filter((j) => !seen.has(j.id) && seen.add(j.id));
}

// Agent 2 - Runner: executes one job reruns times, records every attempt.
export function runJob(job, { cwd = process.cwd(), timeoutMs = 60000 } = {}) {
  const reruns = job.reruns ?? 1;
  if (!Number.isSafeInteger(reruns) || reruns < 1) {
    throw new RangeError("reruns must be a positive safe integer");
  }
  const attempts = [];
  for (let i = 0; i < reruns; i++) {
    const started = Date.now();
    const r = spawnSync(job.command[0], job.command.slice(1), { cwd, encoding: "utf8", timeout: timeoutMs });
    attempts.push({ attempt: i + 1, exitCode: r.status ?? -1, ms: Date.now() - started,
      tail: ((r.stdout ?? "") + (r.stderr ?? "")).trim().split("\n").slice(-3).join(" | ").slice(0, 300) });
  }
  return attempts;
}

// Agent 3 - Triager: classifies from attempt evidence only.
export function triage(attempts) {
  const passes = attempts.filter((a) => a.exitCode === 0).length;
  if (passes === attempts.length) return { verdict: "stable-pass", passes, total: attempts.length };
  if (passes === 0) return { verdict: "stable-fail", passes, total: attempts.length };
  return { verdict: "flaky", passes, total: attempts.length,
    flakeRate: Number(((attempts.length - passes) / attempts.length).toFixed(2)) };
}

// Agent 4 - Reporter: honest morning report, failures first.
export function morningReport(state, generatedAt = new Date().toISOString()) {
  const rows = Object.values(state.completed);
  const by = (v) => rows.filter((r) => r.verdict === v);
  const line = (r) => `- **${r.name}** (${r.id}): ${r.verdict}, ${r.passes}/${r.total} passed` +
    (r.flakeRate !== undefined ? `, flake rate ${r.flakeRate}` : "") + `, last run ${r.finishedAt}`;
  const attention = by("flaky").concat(by("stable-fail")).map(line);
  const stable = by("stable-pass").map(line);
  return [
    "# Morning report - NightWatch QA", "",
    `Generated: ${generatedAt}`, `Cycles completed: ${state.cycles}`,
    `Jobs finished: ${rows.length} (flaky ${by("flaky").length}, stable-fail ${by("stable-fail").length}, stable-pass ${by("stable-pass").length})`, "",
    "## Needs your attention", ...(attention.length ? attention : ["- Nothing. All jobs passed every rerun."]), "",
    "## Stable", ...(stable.length ? stable : ["- None yet."]), "",
    "Honest notes: verdicts come only from recorded exit codes in runs/*.jsonl. No result is inferred or backfilled."
  ].join("\n") + "\n";
}

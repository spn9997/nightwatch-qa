import { join } from "node:path";
import { mkdirSync, writeFileSync } from "node:fs";
import { scout, runJob, triage, morningReport } from "./agents.mjs";
import { loadState, saveState, appendLog } from "./state.mjs";

// One QA cycle. Crash-safe: state is checkpointed after every job, so a killed
// process resumes without redoing finished jobs (the pull-the-plug test).
export function runCycle({ config, workDir, force = false, log = appendLog }) {
  const stateFile = join(workDir, "state.json");
  const runsDir = join(workDir, "runs");
  const state = loadState(stateFile);
  if (!state.startedAt) state.startedAt = new Date().toISOString();
  const queue = scout(config);
  log(runsDir, { event: "cycle.start", agent: "scout", jobs: queue.map((j) => j.id) });
  for (const job of queue) {
    if (!force && state.completed[job.id]) {
      log(runsDir, { event: "job.skip", agent: "runner", job: job.id, reason: "already completed (resume)" });
      continue;
    }
    log(runsDir, { event: "job.start", agent: "runner", job: job.id, reruns: job.reruns ?? 1 });
    const attempts = runJob(job, { cwd: workDir });
    const verdict = triage(attempts);
    state.completed[job.id] = { id: job.id, name: job.name, ...verdict,
      attempts: attempts.map(({ attempt, exitCode, ms }) => ({ attempt, exitCode, ms })),
      finishedAt: new Date().toISOString() };
    saveState(stateFile, state);
    log(runsDir, { event: "job.done", agent: "triager", job: job.id, ...verdict });
  }
  state.cycles += 1;
  saveState(stateFile, state);
  mkdirSync(runsDir, { recursive: true });
  writeFileSync(join(runsDir, "MORNING_REPORT.md"), morningReport(state));
  log(runsDir, { event: "cycle.done", agent: "reporter", cycles: state.cycles });
  return state;
}

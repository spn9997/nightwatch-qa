// The unattended >=6-hour run. Loops QA cycles, appends timestamped JSONL log
// lines to runs/, heartbeats between cycles, checkpoints state after every job.
// It never backfills or fabricates entries: every line is written when it happens.
// The run window (start, deadline, cycle count) is persisted in
// runs/night-run.json, so if the process is killed and restarted inside the
// window it resumes the same window and logs a night.resume line — the gap
// stays visible in the log, nothing is hidden. A completed window exits 0
// and will not restart unless --fresh is passed.
// Usage: node scripts/night-shift.mjs --hours 6 --interval-min 10 [--fresh]
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runCycle } from "../src/runner.mjs";
import { appendLog } from "../src/state.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i >= 0 ? Number(process.argv[i + 1]) : fallback; };
const hours = arg("--hours", 6);
const intervalMs = arg("--interval-min", 10) * 60_000;
const fresh = process.argv.includes("--fresh");
const runsDir = join(root, "runs");
mkdirSync(runsDir, { recursive: true });
const windowPath = join(runsDir, "night-run.json");
const saveWindow = (w) => writeFileSync(windowPath, JSON.stringify(w, null, 2));

let win = null;
if (!fresh && existsSync(windowPath)) {
  try { win = JSON.parse(readFileSync(windowPath, "utf8")); } catch { win = null; }
}
if (win?.done && !fresh) {
  console.log(`Night shift already completed ${win.cycles} cycles, ended ${win.completedAt}. Pass --fresh for a new window.`);
  process.exit(0);
}
const now = Date.now();
let deadline;
let cycle = 0;
if (win && !win.done && win.deadline > now) {
  // Resume the same window after a kill/restart; log the gap honestly.
  deadline = win.deadline;
  cycle = win.cycles ?? 0;
  appendLog(runsDir, { event: "night.resume", pid: process.pid, cycle,
    windowStarted: new Date(win.startedAt).toISOString(),
    plannedEnd: new Date(deadline).toISOString(),
    gapSinceLastHeartbeatMin: win.lastHeartbeatAt ? Math.round((now - win.lastHeartbeatAt) / 60000) : null });
} else {
  if (win && !win.done && win.deadline <= now) {
    appendLog(runsDir, { event: "night.window_expired", cycles: win.cycles ?? 0,
      windowStarted: new Date(win.startedAt).toISOString(),
      plannedEnd: new Date(win.deadline).toISOString() });
  }
  deadline = now + hours * 3_600_000;
  win = { startedAt: now, deadline, cycles: 0, done: false, lastHeartbeatAt: now };
  saveWindow(win);
  appendLog(runsDir, { event: "night.start", pid: process.pid, hours, intervalMin: intervalMs / 60000,
    plannedEnd: new Date(deadline).toISOString() });
}
writeFileSync(join(runsDir, "night-shift.pid"), String(process.pid));

while (Date.now() < deadline) {
  cycle += 1;
  try {
    const config = JSON.parse(readFileSync(join(root, "qa.config.json"), "utf8"));
    const state = runCycle({ config, workDir: root, force: true });
    appendLog(runsDir, { event: "night.cycle", cycle, totalCycles: state.cycles,
      verdicts: Object.fromEntries(Object.values(state.completed).map((r) => [r.id, r.verdict])) });
  } catch (err) {
    appendLog(runsDir, { event: "night.error", cycle, error: String(err?.message ?? err) });
  }
  win.cycles = cycle;
  win.lastHeartbeatAt = Date.now();
  saveWindow(win);
  const remaining = deadline - Date.now();
  if (remaining <= 0) break;
  appendLog(runsDir, { event: "night.heartbeat", cycle, nextCycleInMin: Math.min(intervalMs, remaining) / 60000 });
  await new Promise((r) => setTimeout(r, Math.min(intervalMs, remaining)));
}
win.done = true;
win.cycles = cycle;
win.completedAt = new Date().toISOString();
saveWindow(win);
appendLog(runsDir, { event: "night.done", cycles: cycle,
  windowStarted: new Date(win.startedAt).toISOString() });
console.log(`Night shift done: ${cycle} cycles. See runs/MORNING_REPORT.md`);

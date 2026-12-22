# Demo video script (≤3:00)

**0:00–0:25 — The chore.** "Flaky tests. Every team reruns suites overnight
and argues in the morning about which failures were real. NightWatch QA is a
four-agent night crew that settles it with evidence." Show README agent table.

**0:25–1:05 — Built with Tirion.** Screen-record Tirion in the project folder
running the TIRION_PROMPT.md pass: plan, edits, tests, SonarQube checks green.
Show the SonarQube Cloud project page with quality gate passing on main.

**1:05–1:50 — Agents at work.** Run `node src/cli.mjs run --force`. Narrate
Scout → Runner (reruns) → Triager verdicts → Reporter. Open
`runs/MORNING_REPORT.md`: seeded flaky test caught at 0.33 flake rate,
always-failing test flagged, stable suite cleared. Flash the JSONL log lines
with timestamps and the ≥6-hour run log (first/last timestamps).

**1:50–2:35 — Pull the plug.** Start `node scripts/night-shift.mjs --hours 6
--interval-min 10`, let one cycle finish, kill the terminal/process mid-cycle.
Restart with `node src/cli.mjs run`. Show `job.skip … already completed
(resume)` in the log and unchanged `finishedAt` in state.json: finished work
is not redone.

**2:35–3:00 — Morning report close.** Show the report again. "Honest verdicts
from recorded exit codes, checkpointed so a 3 AM crash costs nothing. That's
the night shift." End card: repo URL + Night Shift credit.

Recording notes: 1080p, terminal font ≥16px, no sped-up fake timestamps,
keep the kill/restart uncut so judges see it is real.

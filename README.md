# NightWatch QA — the overnight flaky-test hunter

Built for **Night Shift** (WeMakeDevs × Sonar × Future AGI), deadline 23 Dec 2026, 11:59 PM IST.

Every QA team has the same boring night job: rerun the suite, find which tests
fail at random, and leave a report a human can trust in the morning. NightWatch
QA is a small team of four agents that does exactly that, unattended:

| Agent | Job |
|---|---|
| **Scout** | Builds a deduplicated queue of QA jobs from `qa.config.json` |
| **Runner** | Executes each job N times, records exit code + duration per attempt |
| **Triager** | Classifies `stable-pass` / `stable-fail` / `flaky` (with flake rate) from evidence only |
| **Reporter** | Writes `runs/MORNING_REPORT.md`, failures first |

## Why it holds up in the morning

- **Crash-safe checkpoints.** State is written atomically (temp file + rename)
  after every job. Kill the process mid-cycle, restart it, and finished jobs
  are skipped, not redone — the pull-the-plug test, covered by
  `test/runner.test.mjs`.
- **Honest log.** Every step appends a timestamped JSON line to
  `runs/nightshift-YYYY-MM-DD.jsonl` at the moment it happens. Nothing is
  backfilled or inferred; verdicts come only from recorded exit codes.
- **Keyless by default.** The core cycle is plain Node (≥22.18), no API key,
  no network. Omega integration lives in `src/omega-adapter.mjs` +
  `omega.agent.json` / `nightly.schedule.json` (echo model) and activates when
  `@future-agi/omega-core` is installed.

## Run it

```bash
npm test                                   # 5 tests, incl. pull-the-plug resume
node src/cli.mjs run --force               # one QA cycle + morning report
node scripts/night-shift.mjs --hours 6 --interval-min 10   # the unattended night shift
node src/cli.mjs report                    # reprint the morning report
```

Point it at a real repo by editing `qa.config.json`: each job is any command
(e.g. `["npm", "test"]`, `["npx", "playwright", "test"]`) plus a rerun count.
Rerun counts must be positive safe integers; omitted or `null` counts default to 1.
Invalid counts are rejected before the job executes.
The shipped sample includes a stable suite, a seeded flaky test (fails every
3rd run, so demos reproduce), and an always-failing test.

## The 6-hour run

`scripts/night-shift.mjs` loops QA cycles for the requested duration,
heartbeating between cycles, appending to the JSONL log in real time, and
refreshing the morning report each cycle. The submitted log is that file,
produced by actually leaving it running — start time, heartbeat lines, and
cycle verdicts all carry real timestamps.

## Tools used (honest disclosure)

- **Omega** (Future AGI, Apache-2.0): agent framework target; adapter +
  agent/schedule specs included. Verify the adapter against the installed
  v1.0.1 API before the demo.
- **Tirion** (Sonar): see `TIRION_PROMPT.md` — the build/refine pass to run in
  Tirion so it is the main build tool, with SonarQube checks in the loop.
- **SonarQube Cloud**: `sonar-project.properties` + `.github/workflows/sonar.yml`
  (free for public projects; needs `SONAR_TOKEN` secret after connecting).
- Other AI assistance used for scaffolding is disclosed in `SUBMISSION.md`.

## License

MIT — see `LICENSE`.

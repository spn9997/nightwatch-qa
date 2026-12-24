# NightWatch QA — the overnight flaky-test hunter

Built for **Night Shift** (WeMakeDevs × Sonar × Future AGI).

Every QA team has the same boring night job: rerun the suite, find which tests
fail at random, and leave a report a human can trust in the morning. NightWatch
QA is a small team of four agents that does exactly that, unattended:

| Agent | Job |
| --- | --- |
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

```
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
refreshing the morning report each cycle. The submitted log,
`runs/nightshift-2026-12-20.jsonl`, is that file, produced by actually leaving
it running — start time, heartbeat lines, and cycle verdicts all carry real
timestamps. The resulting report is `runs/MORNING_REPORT.md`.

## Tools used (honest disclosure)

- **Omega** (Future AGI, Apache-2.0): agent framework target; adapter +
  agent/schedule specs (`omega.agent.json`, `nightly.schedule.json`) included.
  The core cycle runs keyless in plain Node; the adapter activates when
  `@future-agi/omega-core` is installed.
- **Tirion** (Sonar): used for a build/refine pass (rerun-count validation and
  test coverage), with SonarQube checks in the loop.
- **SonarQube Cloud**: `sonar-project.properties` is included (projectKey
  `nightwatch-qa`), with automatic analysis for this public project.
- Other AI assistance was used for scaffolding and documentation.

## License

MIT — see `LICENSE`.

// Omega integration (Future AGI, Apache-2.0). The core QA cycle is plain Node so it
// also runs keyless; when @future-agi/omega-core is installed, this adapter exposes
// the same four agent roles to Omega. Verify against the installed version before
// the demo: Omega is new (v1.0.1) and its API surface is large. Cookbook refs:
// 39-crash-safe-workflow, 41-nightly-scheduled-agent in github.com/future-agi/omega.
export const AGENT_ROLES = [
  { id: "scout", name: "Scout", instructions: "Build a deduplicated queue of QA jobs from config. Never invent jobs." },
  { id: "runner", name: "Runner", instructions: "Execute each job the configured number of times and record exit codes and durations." },
  { id: "triager", name: "Triager", instructions: "Classify stable-pass, stable-fail or flaky from attempt evidence only." },
  { id: "reporter", name: "Reporter", instructions: "Write the morning report: failures first, honest about what broke." }
];

export async function loadOmega() {
  try {
    return await import("@future-agi/omega-core");
  } catch {
    return null; // keyless/local mode: core runner still works
  }
}

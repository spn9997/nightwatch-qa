import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runCycle } from "./runner.mjs";
import { loadState } from "./state.mjs";
import { morningReport } from "./agents.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [cmd, ...rest] = process.argv.slice(2);
const arg = (name, fallback) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : fallback; };

if (cmd === "run") {
  const config = JSON.parse(readFileSync(join(root, arg("--config", "qa.config.json")), "utf8"));
  const state = runCycle({ config, workDir: root, force: rest.includes("--force") });
  console.log(morningReport(state));
} else if (cmd === "report") {
  console.log(morningReport(loadState(join(root, "state.json"))));
} else {
  console.log("Usage: node src/cli.mjs run [--config qa.config.json] [--force] | report");
  process.exitCode = cmd ? 1 : 0;
}

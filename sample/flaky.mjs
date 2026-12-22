// Seeded flaky sample: fails deterministically every 3rd run so the triager
// has real mixed evidence (not random, so demos reproduce).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const counterFile = new URL("./.flaky-counter", import.meta.url);
const n = existsSync(counterFile) ? Number(readFileSync(counterFile, "utf8")) + 1 : 1;
writeFileSync(counterFile, String(n));
if (n % 3 === 0) { console.error(`flaky sample failed on run ${n} (simulated timing flake)`); process.exit(1); }
console.log(`flaky sample passed on run ${n}`);

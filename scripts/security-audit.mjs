import { spawnSync } from "node:child_process";

const result = spawnSync("bun", ["audit", "--json"], { encoding: "utf8" });

if (result.error) {
  throw result.error;
}

const jsonStart = result.stdout.indexOf("{");
if (jsonStart < 0) {
  if (/no vulnerabilities found/i.test(result.stdout)) {
    console.log("Dependency audit found no vulnerabilities.");
    process.exit(0);
  }
  throw new Error(`Bun audit did not return JSON:\n${result.stdout}\n${result.stderr}`);
}

const findings = JSON.parse(result.stdout.slice(jsonStart));
const counts = { critical: 0, high: 0, moderate: 0, low: 0 };

for (const [packageName, advisories] of Object.entries(findings)) {
  for (const advisory of advisories) {
    const severity = advisory.severity?.toLowerCase();
    if (severity in counts) {
      counts[severity] += 1;
    }
    if (severity === "critical" || severity === "high") {
      console.warn(
        `${severity.toUpperCase()}: ${packageName}: ${advisory.title} (${advisory.url})`,
      );
    }
  }
}

console.log(
  `Dependency audit: ${counts.critical} critical, ${counts.high} high, ${counts.moderate} moderate, ${counts.low} low. Critical and high advisories block CI; lower severities are reported for follow-up.`,
);

if (result.status !== 0 && Object.keys(findings).length === 0) {
  throw new Error(`Bun audit failed:\n${result.stderr}`);
}

if (counts.critical > 0 || counts.high > 0) {
  process.exitCode = 1;
}

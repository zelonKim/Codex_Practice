import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  readTestState,
  sourceFingerprint,
  statePath,
  watchedPaths,
} from "../../scripts/test-policy.mjs";

const inputText = await new Promise((resolve) => {
  let value = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk) => {
    value += chunk;
  });
  process.stdin.on("end", () => resolve(value));
});
let input = {};
try {
  input = JSON.parse(inputText || "{}");
} catch {}

// Codex sets this on the continuation turn after a Stop hook has already blocked.
if (input.stop_hook_active === true) process.exit(0);

const scriptRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
// The workspace can be nested inside a larger Git checkout; use the hook's
// working directory (the package root) rather than Git's top-level directory.
const root = input.cwd ? path.resolve(input.cwd) : scriptRoot;
const fingerprint = await sourceFingerprint(root);
const state = await readTestState(root);
let changed = state ? state.fingerprint !== fingerprint : false;
if (!state) {
  const status = spawnSync(
    "git",
    ["status", "--porcelain", "--", ...watchedPaths],
    { cwd: root, encoding: "utf8" },
  );
  changed = status.status !== 0 || Boolean(status.stdout.trim());
}
if (!changed) process.exit(0);

const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const run = spawnSync(npm, ["test"], {
  cwd: root,
  encoding: "utf8",
  timeout: 600_000,
  maxBuffer: 20 * 1024 * 1024,
});
if (run.stdout) process.stderr.write(run.stdout);
if (run.stderr) process.stderr.write(run.stderr);
let result = null;
try {
  result = JSON.parse(await readFile(statePath(root), "utf8"));
} catch {}
const code = result?.exitCode ?? run.status ?? 1;
const summary = result
  ? `workspace tests exit ${result.workspaceTestsExitCode}; Next build ${result.buildExitCode === null ? "skipped" : `exit ${result.buildExitCode}`}; overall exit ${code}`
  : `npm test could not record a result (exit ${code})`;
process.stdout.write(
  `${JSON.stringify({
    decision: "block",
    reason: `The Stop hook ran npm test because display/calculation files changed since the last recorded test. Result: ${summary}. Report this result, then ask the user once: “테스트 결과를 확인했습니다. 이대로 마무리할까요?” Do not ask again in this turn.`,
  })}\n`,
);

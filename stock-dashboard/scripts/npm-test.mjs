import { writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { sourceFingerprint, statePath } from './test-policy.mjs';

const root = process.cwd();
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const tests = spawnSync(npm, ['run', 'test', '--workspaces', '--if-present'], { cwd: root, stdio: 'inherit' });
const testsCode = tests.status ?? 1;
let buildCode = null;
if (testsCode === 0) {
  const build = spawnSync(npm, ['run', 'build'], { cwd: root, stdio: 'inherit' });
  buildCode = build.status ?? 1;
}
const exitCode = testsCode || buildCode || 0;
const record = {
  fingerprint: await sourceFingerprint(root),
  recordedAt: new Date().toISOString(),
  workspaceTestsExitCode: testsCode,
  buildExitCode: buildCode,
  exitCode,
};
const target = statePath(root);
await writeFile(target, `${JSON.stringify(record, null, 2)}\n`);
process.exitCode = exitCode;

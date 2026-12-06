import { createHash } from 'node:crypto';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

export const watchedPaths = [
  'client/app', 'client/src', 'server/src',
  'package.json', 'client/package.json', 'server/package.json',
];

async function filesUnder(root, relative) {
  const absolute = path.join(root, relative);
  let info;
  try { info = await stat(absolute); } catch { return []; }
  if (info.isFile()) return [relative];
  const entries = await readdir(absolute, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const child = path.join(relative, entry.name);
    if (entry.isDirectory()) files.push(...await filesUnder(root, child));
    else if (entry.isFile()) files.push(child);
  }
  return files;
}

export async function sourceFingerprint(root) {
  const files = (await Promise.all(watchedPaths.map((item) => filesUnder(root, item)))).flat().sort();
  const hash = createHash('sha256');
  for (const file of files) {
    hash.update(file);
    hash.update('\0');
    hash.update(await readFile(path.join(root, file)));
    hash.update('\0');
  }
  return hash.digest('hex');
}

export const statePath = (root) => path.join(root, '.test-run-state.json');

export async function readTestState(root) {
  try { return JSON.parse(await readFile(statePath(root), 'utf8')); } catch { return null; }
}

import nextEnv from '@next/env';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { loadEnvConfig } = nextEnv;
const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
loadEnvConfig(repositoryRoot);

const nextConfig = {};

export default nextConfig;

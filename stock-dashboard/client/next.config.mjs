import nextEnv from '@next/env';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { loadEnvConfig } = nextEnv;
const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
loadEnvConfig(repositoryRoot);

const marketApiOrigin = process.env.MARKET_API_ORIGIN || 'http://localhost:3000';

const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${marketApiOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;

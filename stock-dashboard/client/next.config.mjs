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

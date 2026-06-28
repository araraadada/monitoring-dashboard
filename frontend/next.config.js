/** @type {import('next').NextConfig} */

// Use Docker service name when running inside container, localhost otherwise
const apiHost = process.env.API_HOST || 'monitor-backend';

const nextConfig = {
  output: 'standalone',
  outputFileTracingRoot: __dirname,
  outputFileTracingExcludes: {
    '/*': [
      'node_modules/@swc/core-linux-*/**',
      'node_modules/@esbuild/**',
      'node_modules/sharp/**',
      'node_modules/caniuse-lite/**',
    ],
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `http://${apiHost}:5000/api/:path*`,
      },
      {
        source: '/hubs/:path*',
        destination: `http://${apiHost}:5000/hubs/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;

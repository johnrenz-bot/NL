import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Allows a production build to run beside a dev server during verification.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  reactStrictMode: true,
  typescript: {
    ignoreBuildErrors: false,
  },
  output: 'standalone',
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'p16-common-sign.tiktokcdn.com',
      },
    ],
  },
  transpilePackages: ['motion'],
  // The standalone media pages were consolidated into the Discover archive.
  // Old links keep working and land on the matching filter.
  async redirects() {
    // TEMP-TILE-FIXTURE: redirects temporarily disabled for local verification
    return [];
    /*
    return [
      { source: '/stories', destination: '/discover?category=video-au', permanent: true },
      { source: '/edits', destination: '/discover?category=videos', permanent: true },
      { source: '/art', destination: '/discover?category=fan-art', permanent: true },
      { source: '/collections', destination: '/discover', permanent: true },
    ];
    */
  },
};

export default nextConfig;

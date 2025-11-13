import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  eslint: {
    ignoreDuringBuilds: true,
  },
  
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'pub-7fd371e17e5a46a08bd9c68375445540.r2.dev',
        pathname: '/**',
      },
    ],
  },
  
  // Add rewrites for Firebase Auth action links
  async rewrites() {
    return [
      { source: '/__/auth/action', destination: '/auth/action', },
      { source: '/__/auth/handler', destination: '/auth/handler' },
    ];
  },

  output: 'standalone', // ensures dynamic server functions are bundled
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  eslint: {
    ignoreDuringBuilds: true,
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

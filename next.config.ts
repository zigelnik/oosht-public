import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  eslint: {
    ignoreDuringBuilds: true,
  },
  output: 'export', // Enables static export
  
  // Add rewrites for Firebase Auth action links
  async rewrites() {
    return [
      {
        source: '/__/auth/action',
        destination: '/auth/action',
      },
    ];
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  
  // Disable React Strict Mode in development (to prevent double toast)
  reactStrictMode: false,
  
  // Expose environment variables to the server runtime
  serverExternalPackages: ['@auth/supabase-adapter'],
  
  // Explicitly set environment variables for NextAuth
  env: {
    NEXTAUTH_URL: process.env.NEXTAUTH_URL || 'http://20.30.7.205:3001',
    AUTH_URL: process.env.NEXTAUTH_URL || 'http://20.30.7.205:3001',
  },

  // Allow external images from Spotify CDN
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'i.scdn.co',
        pathname: '/image/**',
      },
    ],
  },
};

export default nextConfig;

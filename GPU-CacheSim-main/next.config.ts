
import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
  experimental: {
  },
  // This allows requests from the development environment's origin.
  allowedDevOrigins: [
      'https://6000-firebase-studio-1759462550897.cluster-ubrd2huk7jh6otbgyei4h62ope.cloudworkstations.dev',
  ],
  env: {
    NEXT_PUBLIC_APP_URL: process.env.NODE_ENV === 'development' 
      ? 'http://localhost:9002' 
      // This is a placeholder for your production URL
      // It's recommended to set this in your deployment environment
      : 'http://localhost:9002',
  }
};

export default nextConfig;

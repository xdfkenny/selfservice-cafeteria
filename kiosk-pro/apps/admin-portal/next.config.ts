import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@kiosk-pro/design-system', '@kiosk-pro/domain-core', '@kiosk-pro/types'],
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
};

export default nextConfig;

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@tauri-apps/api'],
  output: 'export',
  images: {
    unoptimized: true,
  },
};

module.exports = nextConfig;

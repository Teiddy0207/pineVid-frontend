/** @type {import('next').NextConfig} */
const nextConfig = {
  // Self-contained server (.next/standalone) for the VPS: no node_modules to ship.
  output: 'standalone',
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig

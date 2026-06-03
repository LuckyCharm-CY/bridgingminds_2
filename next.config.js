/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['formidable', 'face-api.js', '@tensorflow/tfjs'],
  },
  images: {
    domains: ['localhost'],
  },
  webpack: (config, { isServer }) => {
    // face-api.js uses Node.js `fs` module internally — polyfill/ignore it for browser builds
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
        os: false,
        stream: false,
        buffer: false,
      }
    }
    return config
  },
}

module.exports = nextConfig

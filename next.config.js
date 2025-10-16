/** @type {import('next').NextConfig} */
const nextConfig = {
  // Production optimizations
  output: 'standalone',
  compress: true,
  
  // Enable experimental features for better performance
  experimental: {
    optimizeCss: true,
    scrollRestoration: true,
  },
  
  // Image optimization configuration
  images: {
    domains: [
      'images.unsplash.com',
      'unsplash.com',
      'via.placeholder.com'
    ],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
    formats: ['image/webp', 'image/avif'],
    minimumCacheTTL: 31536000, // 1 year
  },
  
  // Security headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
      // Cache static assets
      {
        source: '/(_next/static|favicon.ico)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ]
  },

  // API routes optimization
  async redirects() {
    return [
      {
        source: '/home',
        destination: '/home-dashboard',
        permanent: true,
      },
    ]
  },

  // Webpack optimizations
  webpack: (config, { isServer, webpack }) => {
    // Optimize bundle size
    config.optimization.splitChunks = {
      chunks: 'all',
      cacheGroups: {
        default: {
          minChunks: 2,
          priority: -20,
          reuseExistingChunk: true,
        },
        vendor: {
          test: /[\\/]node_modules[\\/]/,
          name: 'vendors',
          priority: -10,
          chunks: 'all',
        },
        framer: {
          test: /[\\/]node_modules[\\/](framer-motion)[\\/]/,
          name: 'framer-motion',
          priority: 10,
          chunks: 'all',
        },
        lucide: {
          test: /[\\/]node_modules[\\/](lucide-react)[\\/]/,
          name: 'lucide-react',
          priority: 10,
          chunks: 'all',
        },
      },
    }
    
    return config
  },

  // Environment variables
  env: {
    DERIV_APP_ID: process.env.DERIV_APP_ID || '1089',
    DERIV_API_URL: process.env.DERIV_API_URL || 'wss://ws.binaryws.com/websockets/v3',
  },

  // Build optimization
  swcMinify: true,
  poweredByHeader: false,
}

module.exports = nextConfig
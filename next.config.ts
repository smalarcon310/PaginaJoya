import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const supabaseURL = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseImagePattern = supabaseURL
  ? (() => {
      const url = new URL(supabaseURL)
      return {
        protocol: url.protocol.slice(0, -1) as 'http' | 'https',
        hostname: url.hostname,
        port: url.port,
        pathname: '/storage/v1/object/public/**',
      }
    })()
  : null

const nextConfig: NextConfig = {
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
  output: 'standalone',
  images: {
    remotePatterns: supabaseImagePattern ? [supabaseImagePattern] : [],
  },
  enablePrerenderSourceMaps: false,
  experimental: {
    cpus: 2,
  },
}

export default nextConfig

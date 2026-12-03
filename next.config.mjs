/** @type {import('next').NextConfig} */
const backendUrl = (
  process.env.BACKEND_URL ||
  process.env.API_PROXY_TARGET ||
  'http://127.0.0.1:4000'
).replace(/\/$/, '')

const nextConfig = {
  // Airo / GoDaddy preview hosts hit /_next/* cross-origin in "dev" mode
  allowedDevOrigins: [
    'localhost',
    '127.0.0.1',
    '*.preview.c37.airoapp.ai',
    '*.airoapp.ai',
    '*.godaddy.com',
  ],
  // Proxy REST to Express via Next rewrites so multi Set-Cookie (me_access +
  // me_refresh + me_remember) is preserved. Custom server only proxies Socket.IO.
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/api/:path*',
          destination: `${backendUrl}/api/:path*`,
        },
      ],
    }
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.movingeasy.co.nz' }],
        destination: 'https://movingeasy.co.nz/:path*',
        permanent: true,
      },
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.amazonaws.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
}

export default nextConfig

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Airo / GoDaddy preview hosts hit /_next/* cross-origin in "dev" mode
  allowedDevOrigins: [
    'localhost',
    '127.0.0.1',
    '*.preview.c37.airoapp.ai',
    '*.airoapp.ai',
    '*.godaddy.com',
  ],
  // Canonical host is apex (matches NEXT_PUBLIC_APP_URL). www currently
  // serves a broken home RSC (Mongo-backed Suspense digests); send everyone
  // to the working apex deployment.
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

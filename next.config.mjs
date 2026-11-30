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

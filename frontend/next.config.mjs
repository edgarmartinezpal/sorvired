/** @type {import('next').NextConfig} */
const nextConfig = {
  // output: 'export', // Descomentar para generar build estático (requerido para Electron)
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://127.0.0.1:3000/api/:path*',
      },
    ]
  },
}

export default nextConfig


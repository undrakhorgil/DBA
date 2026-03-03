/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverComponentsExternalPackages: ['sql.js'],
  },
  env: {
    ORACLE_USER: process.env.ORACLE_USER || 'system',
    ORACLE_PASSWORD: process.env.ORACLE_PASSWORD || 'oracle',
    ORACLE_CONNECTION_STRING: process.env.ORACLE_CONNECTION_STRING || 'localhost:1521/ORCLPDB1',
    JWT_SECRET: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
  },
}

module.exports = nextConfig

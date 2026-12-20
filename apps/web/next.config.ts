import type { NextConfig } from 'next';

const configuracion: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  allowedDevOrigins: ['192.168.101.111'],
  transpilePackages: ['@presupuestos/dominio'],
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default configuracion;

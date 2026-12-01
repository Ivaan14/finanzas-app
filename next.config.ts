import type { NextConfig } from 'next';

/**
 * La app se publica como sitio estatico en GitHub Pages: no hay servidor,
 * todo corre en el navegador. `basePath` es el nombre del repositorio,
 * porque Pages sirve el sitio en usuario.github.io/<repositorio>.
 */
const repositorio = 'finanzas-app';
const enPages = process.env.GITHUB_ACTIONS === 'true';

const nextConfig: NextConfig = {
  output: 'export',
  reactStrictMode: true,
  trailingSlash: true,
  basePath: enPages ? `/${repositorio}` : '',
  assetPrefix: enPages ? `/${repositorio}/` : '',
  images: { unoptimized: true },
  env: {
    NEXT_PUBLIC_BASE_PATH: enPages ? `/${repositorio}` : '',
  },
};

export default nextConfig;

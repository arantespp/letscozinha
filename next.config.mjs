import bundleAnalyzer from '@next/bundle-analyzer';

/** @type {import('next').NextConfig} */
const nextConfig = {
  // O robots.txt bloqueia /api/, então o que é público sai por outra URL. O
  // Pages Router não aceita rota dinâmica com sufixo (`[slug].md`).
  rewrites: async () => [
    { source: '/feed.xml', destination: '/api/feed.xml' },
    { source: '/fotos/:id([^/]+)\\.jpg', destination: '/api/fotos/:id' },
    {
      source: '/:collection(receitas|categorias|ebooks)\\.md',
      destination: '/api/md/:collection',
    },
    {
      source: '/:collection(receitas|categorias|ebooks)/:slug([^/]+)\\.md',
      destination: '/api/md/:collection/:slug',
    },
  ],
  images: {
    minimumCacheTTL: 31536000, // 1 year
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      {
        hostname: 'cdn.lets.rocks',
      },
      {
        protocol: 'https',
        hostname: 'www.letscozinha.com.br',
        pathname: '/fotos/**',
      },
    ],
  },
};

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

export default withBundleAnalyzer(nextConfig);

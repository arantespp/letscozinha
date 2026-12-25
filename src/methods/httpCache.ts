import type { ServerResponse } from 'node:http';

/** Cache na CDN por uma hora; por mais um dia, a cópia antiga é servida enquanto a nova é gerada. */
export const setCdnCache = (res: ServerResponse) => {
  res.setHeader(
    'Cache-Control',
    'public, s-maxage=3600, stale-while-revalidate=86400'
  );
};

/** Falha do CMS: 503 diz aos buscadores para voltar depois, sem desindexar. */
export const setUnavailable = (res: ServerResponse) => {
  res.statusCode = 503;
  res.setHeader('Retry-After', '300');
  res.setHeader('Cache-Control', 'no-store');
};

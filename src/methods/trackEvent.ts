import { track } from '@vercel/analytics';

/** Onde o clique aconteceu, para comparar as posições entre si. */
export type EbookClickPlacement =
  'receita' | 'receita-exclusiva-topo' | 'receita-exclusiva' | 'card';

type Events = {
  /** Clique que leva à página de vendas de um e-book */
  clique_ebook: { ebook: string; posicao: EbookClickPlacement; pagina: string };
  /** Clique que abre o checkout */
  clique_comprar: { ebook: string };
};

/**
 * Registra um evento no Vercel Web Analytics, sem cookies. As visitas às
 * páginas são registradas pelo `<Analytics />` de `_app.tsx`.
 */
export const trackEvent = <Name extends keyof Events>(
  name: Name,
  data: Events[Name]
) => track(name, data);

export const trackEbookClick = (args: {
  ebook: string;
  placement: EbookClickPlacement;
}) =>
  trackEvent('clique_ebook', {
    ebook: args.ebook,
    posicao: args.placement,
    pagina: window.location.pathname,
  });

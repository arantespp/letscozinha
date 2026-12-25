import { getUrl } from './getUrl';

type Entry = { slug: string; updatedAt: string };

const latest = (entries: Entry[]) =>
  entries.reduce(
    (acc, { updatedAt }) => (updatedAt > acc ? updatedAt : acc),
    ''
  );

/**
 * `lastmod` só aparece quando corresponde ao conteúdo da página: o Google passa
 * a ignorá-lo em sites que o preenchem sem critério. Páginas institucionais
 * não têm essa data, então ficam sem ele.
 *
 * https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
 */
export const getSitemap = (args: {
  recipes: Entry[];
  categories: Entry[];
  ebooks: Entry[];
}) => {
  const { recipes, categories, ebooks } = args;

  const toPages = (dir: string, entries: Entry[]) =>
    entries
      .map(({ slug, updatedAt }) => ({
        path: `/${dir}/${slug}`,
        lastmod: updatedAt,
      }))
      .sort((a, b) => a.path.localeCompare(b.path));

  const pages: { path: string; lastmod?: string }[] = [
    { path: '/', lastmod: latest([...recipes, ...ebooks]) },
    { path: '/receitas', lastmod: latest(recipes) },
    { path: '/receitas/todas-as-receitas', lastmod: latest(recipes) },
    { path: '/categorias', lastmod: latest(categories) },
    { path: '/ebooks', lastmod: latest(ebooks) },
    { path: '/conheca-a-lets' },
    { path: '/contato' },
    { path: '/politica-de-privacidade' },
    { path: '/termos-de-uso' },
    ...toPages('categorias', categories),
    ...toPages('receitas', recipes),
    ...toPages('ebooks', ebooks),
  ];

  const urls = pages.map(({ path, lastmod }) =>
    [
      '  <url>',
      `    <loc>${getUrl(path)}</loc>`,
      ...(lastmod ? [`    <lastmod>${lastmod}</lastmod>`] : []),
      '  </url>',
    ].join('\n')
  );

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
  ].join('\n');
};

import { getBreadcrumbSchema } from 'src/methods/getBreadcrumbSchema';
import { getCategoryTitle } from 'src/methods/getCategoryTitle';
import { getEbookSchema } from 'src/methods/getEbookSchema';
import { getMetaDescription } from 'src/methods/getMetaDescription';
import { getSitemap } from 'src/methods/getSitemap';
import {
  getNotFound,
  getRecipeRevalidate,
  getRevalidate,
} from 'src/methods/pageFailure';
import { parsePage } from 'src/methods/parsePage';
import { pickPublicEbook } from 'src/methods/publicContent';
import { ebook } from '../fixtures/ebook';

test('breadcrumb usa URLs absolutas e omite a da página atual', () => {
  expect(
    getBreadcrumbSchema([
      { name: 'Home', href: '/' },
      { name: 'Receitas', href: '/receitas' },
      { name: 'Bolo', href: '/receitas/bolo' },
    ])
  ).toEqual({
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://www.letscozinha.com.br/',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Receitas',
        item: 'https://www.letscozinha.com.br/receitas',
      },
      { '@type': 'ListItem', position: 3, name: 'Bolo' },
    ],
  });
  expect(getBreadcrumbSchema([{ name: 'Home', href: '/' }])).toBeNull();
});

test('e-book sem checkout ou preço não tem oferta', () => {
  expect(getEbookSchema(pickPublicEbook(ebook))).toMatchObject({
    offers: { price: 19.99, priceCurrency: 'BRL' },
  });
  expect(
    getEbookSchema(pickPublicEbook({ ...ebook, checkout_url: null }))
  ).not.toHaveProperty('offers');
});

test('getMetaDescription corta no fim de uma palavra', () => {
  expect(getMetaDescription('Olá!\n\nBem-vindos')).toBe('Olá! Bem-vindos');
  expect(getMetaDescription(null)).toBe('');

  const cut = getMetaDescription('palavra, '.repeat(30));
  expect(cut.length).toBeLessThanOrEqual(161);
  expect(cut).toMatch(/palavra…$/);
});

test.each([
  [undefined, 1],
  ['1', 1],
  ['12', 12],
  ['0', null],
  ['-1', null],
  ['abc', null],
  [['1', '2'], null],
])('parsePage(%j) -> %j', (value, expected) => {
  expect(parsePage(value)).toBe(expected);
});

test.each([
  [0, 'Páscoa'],
  [1, 'Páscoa: 1 receita'],
  [6, 'Páscoa: 6 receitas'],
])('getCategoryTitle com %i', (count, expected) => {
  expect(getCategoryTitle({ nome: 'Páscoa ', count })).toBe(expected);
});

test('sitemap só informa lastmod quando conhece a data da página', () => {
  const sitemap = getSitemap({
    recipes: [
      { slug: 'b', updatedAt: '2024-01-01T00:00:00.000Z' },
      { slug: 'a', updatedAt: '2025-01-01T00:00:00.000Z' },
    ],
    categories: [{ slug: 'doces', updatedAt: '2024-02-01T00:00:00.000Z' }],
    ebooks: [{ slug: 'natal', updatedAt: '2024-03-01T00:00:00.000Z' }],
  });

  const getEntry = (path: string) =>
    sitemap
      .split('<url>')
      .find((entry) =>
        entry.includes(`<loc>https://www.letscozinha.com.br${path}</loc>`)
      );

  expect(getEntry('/receitas')).toContain('2025-01-01');
  expect(getEntry('/receitas/b')).toContain('2024-01-01');
  expect(getEntry('/ebooks')).toContain('2024-03-01');
  expect(getEntry('/contato')).not.toContain('lastmod');
});

describe('falha do CMS em getStaticProps', () => {
  const failure = { status: 'rejected' as const, reason: new Error('CMS') };
  const success = { status: 'fulfilled' as const, value: undefined };

  afterEach(() => {
    delete process.env.NEXT_PHASE;
  });

  test('no site publicado, o erro sobe e a última versão é mantida', () => {
    expect(() => getNotFound(failure)).toThrow('CMS');
    expect(() => getRevalidate([success, failure])).toThrow('CMS');
  });

  test('no build, a página é refeita em um minuto', () => {
    process.env.NEXT_PHASE = 'phase-production-build';

    expect(getNotFound(failure)).toEqual({ notFound: true, revalidate: 60 });
    expect(getRevalidate([failure])).toBe(60);
  });

  test('sem falha, vale o 404 e a validade normal', () => {
    expect(getNotFound(success)).toEqual({ notFound: true, revalidate: 3600 });
    expect(getRevalidate([success])).toBe(3600);
  });

  test('a receita completa vale sete dias; a incompleta, uma hora', () => {
    const revalidate = (
      results: PromiseSettledResult<unknown>[],
      isComplete = true
    ) => getRecipeRevalidate({ results, isComplete });

    expect(revalidate([success])).toBe(604800);
    expect(revalidate([success, failure])).toBe(3600);
    expect(revalidate([success], false)).toBe(3600);
  });
});

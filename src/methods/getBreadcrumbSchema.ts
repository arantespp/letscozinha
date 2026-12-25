import type { BreadcrumbList } from 'schema-dts';
import { getUrl } from './getUrl';

/**
 * O último item é a página atual e fica sem `item`: o Google usa a URL dela.
 * Com menos de dois itens não há trilha, então não há schema.
 *
 * https://developers.google.com/search/docs/appearance/structured-data/breadcrumb
 */
export function getBreadcrumbSchema(
  breadcrumbs: { name: string; href?: string }[]
): BreadcrumbList | null {
  if (breadcrumbs.length < 2) return null;

  return {
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map(({ name, href }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      ...(href && index < breadcrumbs.length - 1 ? { item: getUrl(href) } : {}),
    })),
  };
}

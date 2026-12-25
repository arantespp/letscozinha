import type { Product } from 'schema-dts';
import { WEBSITE_NAME } from 'src/constants';
import { getUrl } from './getUrl';
import type { PublicEbook } from './publicContent';

/**
 * https://developers.google.com/search/docs/appearance/structured-data/product-snippet
 */
export const getEbookSchema = (ebook: PublicEbook): Product => {
  const url = getUrl(`/ebooks/${ebook.slug}`);

  return {
    '@type': 'Product',
    name: ebook.titulo,
    description: ebook.meta_descricao,
    url,
    category: 'E-book',
    brand: { '@type': 'Brand', name: WEBSITE_NAME },
    ...(ebook.imagem?.url ? { image: ebook.imagem.url } : {}),
    ...(ebook.preco && ebook.checkout_url
      ? {
          offers: {
            '@type': 'Offer',
            url,
            price: ebook.preco,
            priceCurrency: 'BRL',
            availability: 'https://schema.org/InStock',
          },
        }
      : {}),
  };
};

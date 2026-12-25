import type { NextApiRequest, NextApiResponse } from 'next';
import { BASE_URL, WEBSITE_NAME } from 'src/constants';
import { getRecipesWithPagination } from 'src/cms/recipes';
import { getLetsCozinha } from 'src/cms/singleTypes';
import { getRecipeUrl } from 'src/methods/getRecipeUrl';
import { getUrl } from 'src/methods/getUrl';
import { setCdnCache, setUnavailable } from 'src/methods/httpCache';
import RSS from 'rss';

const NUMBER_OF_RECIPES_IN_FEED = 10;

/** Servido em `/feed.xml` (rewrite): o robots.txt bloqueia `/api/`. */
export default async function handler(
  _req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    const [{ letsCozinha }, { data }] = await Promise.all([
      getLetsCozinha(),
      getRecipesWithPagination({ pageSize: NUMBER_OF_RECIPES_IN_FEED }),
    ]);

    const feed = new RSS({
      title: letsCozinha.titulo,
      description: letsCozinha.descricao,
      site_url: BASE_URL,
      feed_url: getUrl('/feed.xml'),
      copyright: `${new Date().getFullYear()} ${WEBSITE_NAME}`,
      language: 'pt-BR',
      pubDate: data[0]?.updatedAt,
    });

    data.forEach((recipe) => {
      const image = recipe.imagens?.[0];

      feed.item({
        title: recipe.nome,
        description: recipe.meta_descricao,
        url: getRecipeUrl(recipe),
        date: recipe.createdAt,
        ...(image ? { enclosure: { url: image.url, type: image.mime } } : {}),
      });
    });

    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    setCdnCache(res);
    res.send(feed.xml({ indent: true }));
  } catch (error) {
    console.error('Erro ao gerar o feed:', error);
    setUnavailable(res);
    res.send('Feed indisponível');
  }
}

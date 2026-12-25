import type { NextApiRequest, NextApiResponse } from 'next';
import { getAllCategories, getCategory } from 'src/cms/categories';
import { getAllEbooks, getEbook } from 'src/cms/ebooks';
import {
  getAllSimplifiedRecipes,
  getRecipe,
  getRecommendedEbook,
  searchSimilarRecipes,
} from 'src/cms/recipes';
import { getLetsCozinhaLets } from 'src/cms/singleTypes';
import { getCategoryRecipes } from 'src/methods/getCategoryRecipes';
import { getUrl } from 'src/methods/getUrl';
import { setCdnCache, setUnavailable } from 'src/methods/httpCache';
import {
  getCategoriesMarkdown,
  getCategoryMarkdown,
  getEbookMarkdown,
  getEbooksMarkdown,
  getRecipeMarkdown,
  getRecipesMarkdown,
} from 'src/methods/markdownDocuments';

type Collection = {
  list: () => Promise<string>;
  /** null quando o conteúdo não existe */
  item: (slug: string) => Promise<string | null>;
};

const collections = new Map<string, Collection>([
  [
    'receitas',
    {
      list: async () =>
        getRecipesMarkdown(
          (await getAllSimplifiedRecipes()).allSimplifiedRecipes
        ),
      item: async (slug) => {
        const recipe = await getRecipe({ slug });
        if (!recipe) return null;

        const [lets, ebook, similarRecipes] = await Promise.all([
          getLetsCozinhaLets().catch(() => null),
          recipe.mostrar_ebook
            ? null
            : getRecommendedEbook(recipe).catch(() => null),
          searchSimilarRecipes({ recipe }).catch(() => []),
        ]);

        return getRecipeMarkdown({
          recipe,
          author: lets?.letsCozinhaLets.nome,
          ebook,
          similarRecipes,
        });
      },
    },
  ],
  [
    'categorias',
    {
      list: async () =>
        getCategoriesMarkdown((await getAllCategories()).allCategories),
      item: async (slug) => {
        const category = await getCategory({ slug });
        if (!category) return null;

        return getCategoryMarkdown({
          category,
          recipes: await getCategoryRecipes(category.documentId),
        });
      },
    },
  ],
  [
    'ebooks',
    {
      list: async () => getEbooksMarkdown((await getAllEbooks()).allEbooks),
      item: async (slug) => {
        const ebook = await getEbook({ slug });
        return ebook ? getEbookMarkdown(ebook) : null;
      },
    },
  ],
]);

/**
 * Markdown das páginas, servido em `/<coleção>.md` e `/<coleção>/<slug>.md`
 * pelos rewrites de `next.config.mjs`.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const [name, slug, ...rest] = [req.query.path ?? []].flat();
  const collection = collections.get(name);

  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');

  try {
    const markdown =
      !collection || rest.length > 0
        ? null
        : await (slug ? collection.item(slug) : collection.list());

    if (markdown === null) {
      return res.status(404).send('Página não encontrada');
    }

    // Aponta a página HTML como a versão principal, para não competir com ela
    const page = getUrl(`/${[name, slug].filter(Boolean).join('/')}`);
    res.setHeader('Link', `<${page}>; rel="canonical"`);
    setCdnCache(res);
    return res.send(markdown);
  } catch (error) {
    console.error('Erro ao gerar o Markdown:', error);
    setUnavailable(res);
    return res.send('Conteúdo indisponível no momento');
  }
}

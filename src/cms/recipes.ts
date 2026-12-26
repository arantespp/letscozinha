import * as naturali from './naturali';
import type { Ebook } from './ebooks';
import type { RecipeTimes } from '../methods/recipeTimes';
import type { CMSData, CMSImages, CMSMeta } from './types';

export {
  getAllRecipes,
  getAllSimplifiedRecipes,
  getRecipe,
  getExclusiveRecipeNames,
  getRecommendedEbook,
  searchSimilarRecipes,
} from './naturali';

export const RECIPES_PAGE_SIZE = 10;

export type RecipeAttributes = {
  nome: string;
  descricao: string;
  slug: string;
  receita: string;
  createdAt: string;
  updatedAt: string;
  meta_descricao: string;
  keywords: string;
  imagens?: CMSImages;
  instagram_posts?: {
    url: string;
  }[];
  categorias?: {
    documentId: string;
    nome: string;
    slug: string;
  }[];
  mostrar_ebook?: Ebook;
  rendimento?: string;
} & RecipeTimes;

export type Recipe = CMSData<RecipeAttributes>;

export type SimplifiedRecipe = Pick<
  Recipe,
  'documentId' | 'nome' | 'slug' | 'updatedAt'
>;

/** Receitas para listas: vêm sem o modo de preparo (`receita`). */
export const getRecipes = (args: {
  documentIds?: string[];
  slugs?: string[];
  categoryDocumentId?: string;
  pagination?: {
    page?: number;
    pageSize?: number;
  };
}) =>
  naturali.getRecipes({
    ...args,
    page: args.pagination?.page || 1,
    pageSize: args.pagination?.pageSize || RECIPES_PAGE_SIZE,
  });

/** Receitas para listas, das atualizadas por último para as mais antigas. */
export const getRecipesWithPagination = ({
  page = 1,
  pageSize = RECIPES_PAGE_SIZE,
}: {
  page?: number;
  pageSize?: number;
}) => naturali.getRecipes({ page, pageSize, sort: 'updatedAt' });

/** Em falha responde vazio: quem busca vê "não encontramos", e não um erro. */
export const searchRecipes = async (args: {
  search: string;
  limit?: number;
}): Promise<{ data: Recipe[]; meta: CMSMeta }> => {
  const limit = args.limit || RECIPES_PAGE_SIZE;
  const data = await naturali
    .searchRecipes({ search: args.search, limit })
    .catch((error: unknown) => {
      console.error('Recipe search error:', error);
      return [];
    });

  return {
    data,
    meta: {
      pagination: {
        page: 1,
        pageSize: limit,
        pageCount: 1,
        total: data.length,
      },
    },
  };
};

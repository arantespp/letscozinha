import { API_MAX_LIMIT } from 'src/cms/config';
import { getRecipes } from 'src/cms/recipes';
import { pickRecipeForCard, type RecipeForCard } from './publicContent';

/** Todas as receitas de uma categoria: uma requisição ao CMS a cada 100. */
export const getCategoryRecipes = async (
  categoryDocumentId: string
): Promise<RecipeForCard[]> => {
  const recipes: RecipeForCard[] = [];
  let page = 1;
  let pageCount = 1;

  do {
    const { data, meta } = await getRecipes({
      categoryDocumentId,
      pagination: { page, pageSize: API_MAX_LIMIT },
    });

    recipes.push(...data.map(pickRecipeForCard));
    pageCount = meta?.pagination.pageCount || 1;
    page++;
  } while (page <= pageCount);

  return recipes;
};

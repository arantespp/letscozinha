import { getRecipes } from 'src/cms/recipes';
import { pickRecipeForCard, type RecipeForCard } from './publicContent';

/** Todas as receitas de uma categoria, de uma vez: a listagem já está em memória. */
export const getCategoryRecipes = async (
  categoryDocumentId: string
): Promise<RecipeForCard[]> => {
  const { data } = await getRecipes({
    categoryDocumentId,
    pagination: { pageSize: Number.MAX_SAFE_INTEGER },
  });

  return data.map(pickRecipeForCard);
};

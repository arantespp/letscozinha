import { getUrl } from './getUrl';

export function getRecipeUrl(recipe: { slug: string }) {
  return getUrl(`/receitas/${recipe.slug}`);
}

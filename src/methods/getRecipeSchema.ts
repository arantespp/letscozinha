import type {
  HowToSection,
  HowToStep,
  Recipe as RecipeSchema,
} from 'schema-dts';
import { getImageSchema } from './getImageSchema';
import { getLetsSchema } from './getLetsSchema';
import { getRecipeUrl } from './getRecipeUrl';
import type { RecipeStepsSection } from './parseRecipe';
import { getVisibleRecipe, isExclusiveRecipe } from './publicContent';
import { getTotalMinutes, toIsoDuration } from './recipeTimes';
import type { Recipe } from 'src/cms/recipes';

const getStepsSchema = (steps: string[]) =>
  steps.map((text): HowToStep => ({ '@type': 'HowToStep', text }));

const getInstructionsSchema = (sections: RecipeStepsSection[]) =>
  sections.flatMap(({ name, steps }): (HowToSection | HowToStep)[] =>
    name
      ? [
          {
            '@type': 'HowToSection',
            name,
            itemListElement: getStepsSchema(steps),
          },
        ]
      : getStepsSchema(steps)
  );

/**
 * Só descreve o que a página mostra: nas receitas exclusivas, sem ingredientes
 * e com os passos do preview. Campos que a receita não tem ficam de fora.
 *
 * https://developers.google.com/search/docs/appearance/structured-data/recipe
 */
export async function getRecipeSchema(recipe: Recipe): Promise<RecipeSchema> {
  const { ingredients, sections, recipeYield, ...times } =
    await getVisibleRecipe(recipe);
  const totalMinutes = getTotalMinutes(times);

  const recipeCategory = (recipe.categorias ?? []).map(({ nome }) =>
    nome.trim()
  );

  return {
    '@type': 'Recipe',
    name: recipe.nome,
    url: getRecipeUrl(recipe),
    inLanguage: 'pt-BR',
    ...(recipe.imagens?.length
      ? { image: recipe.imagens.map((image) => getImageSchema(image)) }
      : {}),
    author: await getLetsSchema(),
    datePublished: recipe.createdAt,
    dateModified: recipe.updatedAt,
    ...(recipe.meta_descricao ? { description: recipe.meta_descricao } : {}),
    ...(recipe.keywords ? { keywords: recipe.keywords } : {}),
    ...(recipeCategory.length ? { recipeCategory } : {}),
    ...(recipeYield ? { recipeYield } : {}),
    ...(times.tempo_preparo_min
      ? { prepTime: toIsoDuration(times.tempo_preparo_min) }
      : {}),
    ...(times.tempo_cozimento_min
      ? { cookTime: toIsoDuration(times.tempo_cozimento_min) }
      : {}),
    ...(totalMinutes ? { totalTime: toIsoDuration(totalMinutes) } : {}),
    ...(ingredients.length ? { recipeIngredient: ingredients } : {}),
    ...(sections.length
      ? { recipeInstructions: getInstructionsSchema(sections) }
      : {}),
    ...(isExclusiveRecipe(recipe) ? { isAccessibleForFree: false } : {}),
  };
}

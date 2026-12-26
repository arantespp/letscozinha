import type { Ebook } from 'src/cms/ebooks';
import type { Recipe } from 'src/cms/recipes';
import type { ImageAttributes } from 'src/cms/types';
import { pickEbookForCard, type EbookForCard } from 'src/cms/ebooks';
import { parseRecipe, type ParsedRecipe } from './parseRecipe';
import type { RecipeTimes } from './recipeTimes';

/**
 * Tudo o que uma página devolve em `props` vai para o HTML público
 * (`__NEXT_DATA__`). Estas funções tiram dali o que só o comprador deve ver:
 * o PDF do e-book e o texto completo das receitas exclusivas.
 */

/** Passos do modo de preparo exibidos em uma receita exclusiva. */
const EXCLUSIVE_PREVIEW_STEPS = 2;

type CardImage = Pick<ImageAttributes, 'url' | 'width' | 'height'>;

type CardImageWithFormats = CardImage & { formats?: { small?: CardImage } };

/** Dados mínimos de uma receita para renderizar um RecipeCard. */
export type RecipeForCard = Pick<
  Recipe,
  'id' | 'documentId' | 'nome' | 'slug' | 'meta_descricao' | 'categorias'
> & { imagens?: CardImageWithFormats[] };

const pickImage = ({ url, width, height }: CardImage): CardImage => ({
  url,
  width,
  height,
});

const pickCardImage = (image: CardImageWithFormats): CardImageWithFormats => ({
  ...pickImage(image),
  formats: image.formats?.small
    ? { small: pickImage(image.formats.small) }
    : {},
});

export const pickRecipeForCard = (recipe: RecipeForCard): RecipeForCard => ({
  id: recipe.id,
  documentId: recipe.documentId,
  nome: recipe.nome,
  slug: recipe.slug,
  meta_descricao: recipe.meta_descricao ?? '',
  imagens: (recipe.imagens ?? []).slice(0, 1).map(pickCardImage),
  categorias: (recipe.categorias ?? []).map(({ documentId, nome, slug }) => ({
    documentId,
    nome,
    slug,
  })),
});

export type PublicEbook = EbookForCard &
  Pick<Ebook, 'keywords' | 'pagina_website' | 'checkout_url' | 'updatedAt'>;

export const pickPublicEbook = (ebook: Ebook): PublicEbook => ({
  ...pickEbookForCard(ebook),
  keywords: ebook.keywords,
  pagina_website: ebook.pagina_website,
  checkout_url: ebook.checkout_url,
  updatedAt: ebook.updatedAt,
});

export type PublicRecipe = Omit<Recipe, 'mostrar_ebook'> & {
  mostrar_ebook?: EbookForCard;
};

export const isExclusiveRecipe = (recipe: { mostrar_ebook?: unknown }) =>
  !!recipe.mostrar_ebook;

export const pickPublicRecipe = (recipe: Recipe): PublicRecipe => {
  const { mostrar_ebook, ...rest } = recipe;
  if (!mostrar_ebook) return rest;

  return {
    ...rest,
    receita: '',
    mostrar_ebook: pickEbookForCard(mostrar_ebook),
  };
};

/**
 * O que a página da receita mostra: a receita inteira ou, nas exclusivas,
 * apenas os primeiros passos.
 */
export const getVisibleRecipe = async (
  recipe: Pick<
    Recipe,
    'receita' | 'mostrar_ebook' | 'rendimento' | keyof RecipeTimes
  >
): Promise<ParsedRecipe & RecipeTimes> => {
  const parsed = await parseRecipe(recipe.receita);

  if (!isExclusiveRecipe(recipe)) {
    const { rendimento, tempo_preparo_min, tempo_cozimento_min } = recipe;

    return {
      ...parsed,
      ...(rendimento ? { recipeYield: rendimento } : {}),
      ...(tempo_preparo_min === undefined ? {} : { tempo_preparo_min }),
      ...(tempo_cozimento_min === undefined ? {} : { tempo_cozimento_min }),
    };
  }

  return {
    ingredients: [],
    sections: [
      {
        steps: parsed.sections
          .flatMap(({ steps }) => steps)
          .slice(0, EXCLUSIVE_PREVIEW_STEPS),
      },
    ].filter(({ steps }) => steps.length > 0),
  };
};

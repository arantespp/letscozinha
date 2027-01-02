import * as React from 'react';
import Head from 'next/head';
import type { GetStaticPaths, GetStaticProps } from 'next';
import type { Pluggable } from 'unified';
import { serialize } from 'next-mdx-remote-client/serialize';
import { CategoryTag } from 'src/components/CategoryTag';
import { JsonLd } from 'src/components/JsonLd';
import {
  getExclusiveRecipeNames,
  getRecommendedEbook,
  getRecipe,
  getAllSimplifiedRecipes,
  searchSimilarRecipes,
} from 'src/cms/recipes';
import { pickEbookForCard, type EbookForCard } from 'src/cms/ebooks';
import { MarkdownAlternate } from 'src/components/MarkdownAlternate';
import { RecipeEbookOffer } from 'src/components/RecipeEbookOffer';
import type { RecipeSummary } from 'src/components/RecipeFacts';
import { RecipeHeader } from 'src/components/RecipeHeader';
import { RecipeInstructions } from 'src/components/RecipeInstructions';
import { RecipeByline } from 'src/components/RecipeByline';
import { RecipeInstagramLinks } from 'src/components/RecipeInstagramLinks';
import { RecipeShare } from 'src/components/RecipeShare';
import { RecipesList } from 'src/components/RecipesList';
import { getLetsCozinhaLets } from 'src/cms/singleTypes';
import { getRecipeSchema } from 'src/methods/getRecipeSchema';
import { getMetaDescription } from 'src/methods/getMetaDescription';
import { getUrl } from 'src/methods/getUrl';
import { remarkIngredients } from 'src/methods/remarkIngredients';
import { remarkRecipeSteps } from 'src/methods/remarkRecipeSteps';
import { getNotFound, getRecipeRevalidate } from 'src/methods/pageFailure';
import {
  getVisibleRecipe,
  isExclusiveRecipe as checkExclusiveRecipe,
  pickPublicRecipe,
  pickRecipeForCard,
  type PublicRecipe,
  type RecipeForCard,
} from 'src/methods/publicContent';
import { WEBSITE_NAME } from 'src/constants';
import { ExclusiveRecipePreview } from 'src/components/ExclusiveRecipePreview';
import { getAsideData, type AsideData } from 'src/methods/getAsideData';

type Props = {
  recipe: PublicRecipe;
  recipeSchema: Awaited<ReturnType<typeof getRecipeSchema>> | null;
  summary: RecipeSummary | null;
  letsNome: string;
  similarRecipes: RecipeForCard[];
  recommendedEbook: EbookForCard | null;
  /** Receitas que só o e-book recomendado traz completas */
  ebookRecipes: string[];
  exclusiveInstructions: string[];
  asideData: AsideData;
  ingredientsSource: string;
  stepsSource: string;
};

export default function RecipePage({
  recipe,
  recipeSchema,
  summary,
  letsNome,
  similarRecipes,
  recommendedEbook,
  ebookRecipes,
  exclusiveInstructions,
  ingredientsSource,
  stepsSource,
}: Props) {
  const isExclusiveRecipe = checkExclusiveRecipe(recipe);

  const url = getUrl(`/receitas/${recipe.slug}`);
  const pageTitle = `Receita de ${recipe.nome} | ${WEBSITE_NAME}`;
  const description = getMetaDescription(
    recipe.meta_descricao || recipe.descricao
  );

  return (
    <>
      <Head>
        <title>{pageTitle}</title>
        <meta name="description" content={description} />
        {recipe.keywords && <meta name="keywords" content={recipe.keywords} />}
        <link rel="canonical" href={url} />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={url} />
        <meta property="og:type" content="article" />
        {recipe.imagens?.[0]?.url && (
          <meta property="og:image" content={recipe.imagens[0].url} />
        )}
      </Head>
      <MarkdownAlternate path={`/receitas/${recipe.slug}`} />

      <JsonLd schema={recipeSchema} />

      <div className="flex flex-col gap-lg md:gap-xl">
        <RecipeHeader recipe={recipe} summary={summary} />

        {isExclusiveRecipe && recipe.mostrar_ebook ? (
          <ExclusiveRecipePreview
            instructions={exclusiveInstructions}
            ebook={recipe.mostrar_ebook}
            recipeName={recipe.nome}
          />
        ) : (
          <RecipeInstructions
            ingredientsSource={ingredientsSource}
            stepsSource={stepsSource}
          />
        )}

        {!isExclusiveRecipe && recommendedEbook && (
          <RecipeEbookOffer
            ebook={recommendedEbook}
            exclusiveRecipes={ebookRecipes}
          />
        )}

        {!isExclusiveRecipe && similarRecipes.length > 0 && (
          <section>
            <h2>Confira também</h2>
            <RecipesList
              recipes={similarRecipes}
              variant="compact"
              desktopColumns={4}
            />
          </section>
        )}

        {!isExclusiveRecipe && <RecipeShare recipe={recipe} />}

        <footer className="space-y-sm">
          <RecipeByline
            author={letsNome}
            publishedAt={recipe.createdAt}
            updatedAt={recipe.updatedAt}
          />
          {recipe.categorias && recipe.categorias.length > 0 && (
            <div className="flex flex-wrap gap-xs">
              {recipe.categorias.map((categoria) => (
                <CategoryTag
                  key={categoria.slug}
                  nome={categoria.nome}
                  slug={categoria.slug}
                />
              ))}
            </div>
          )}
          <RecipeInstagramLinks instagram_posts={recipe.instagram_posts} />
        </footer>
      </div>
    </>
  );
}

// A largura toda é da receita: os ingredientes ocupam o lugar do aside
RecipePage.asideSections = false as const;

export const getStaticPaths: GetStaticPaths = async () => {
  try {
    const { allSimplifiedRecipes } = await getAllSimplifiedRecipes();

    return {
      paths: allSimplifiedRecipes.map((recipe) => ({
        params: { slug: recipe.slug },
      })),
      fallback: 'blocking',
    };
  } catch {
    return { paths: [], fallback: 'blocking' };
  }
};

const compileRecipe = async (source: string, remarkPlugins: Pluggable[]) => {
  const result = await serialize({
    source: source ?? '',
    options: { mdxOptions: { remarkPlugins } },
  });

  if ('error' in result) throw result.error;
  return result.compiledSource;
};

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const slug = params?.slug as string;

  const [recipeResult] = await Promise.allSettled([getRecipe({ slug })]);

  const recipe =
    recipeResult.status === 'fulfilled' ? recipeResult.value : null;

  if (!recipe) {
    return getNotFound(recipeResult);
  }

  const isExclusive = checkExclusiveRecipe(recipe);
  const { ingredients, sections, recipeYield, ...times } =
    await getVisibleRecipe(recipe);
  const steps = sections.flatMap((section) => section.steps);

  const [
    letsResult,
    recipeSchemaResult,
    similarRecipesResult,
    recommendedEbookResult,
    asideDataResult,
    ingredientsSource,
    stepsSource,
  ] = await Promise.allSettled([
    getLetsCozinhaLets(),
    getRecipeSchema(recipe),
    isExclusive ? [] : searchSimilarRecipes({ recipe }),
    isExclusive ? null : getRecommendedEbook(recipe),
    getAsideData(),
    isExclusive || ingredients.length === 0
      ? ''
      : compileRecipe(recipe.receita, [[remarkIngredients, { keep: 'only' }]]),
    isExclusive
      ? ''
      : compileRecipe(recipe.receita, [
          ...(ingredients.length === 0
            ? []
            : [[remarkIngredients, { keep: 'without' }] as Pluggable]),
          remarkRecipeSteps,
        ]),
  ]);

  const [ebookRecipesResult] = await Promise.allSettled([
    recommendedEbookResult.status === 'fulfilled' &&
    recommendedEbookResult.value
      ? getExclusiveRecipeNames(recommendedEbookResult.value)
      : [],
  ]);

  const similarRecipes =
    similarRecipesResult.status === 'fulfilled'
      ? similarRecipesResult.value
      : [];

  // O Next.js rejeita `undefined` em props; o round-trip por JSON o remove
  const recipeSchema =
    recipeSchemaResult.status === 'fulfilled' && recipeSchemaResult.value
      ? JSON.parse(JSON.stringify(recipeSchemaResult.value))
      : null;

  const asideData =
    asideDataResult.status === 'fulfilled'
      ? asideDataResult.value
      : {
          featuredEbook: null,
          letsProfile: null,
          categoriesWithCounts: [],
          siteDescricao: null,
        };

  return {
    props: {
      recipe: pickPublicRecipe(recipe),
      recipeSchema,
      summary: isExclusive
        ? null
        : {
            ingredientsCount: ingredients.length,
            stepsCount: steps.length,
            ...(recipeYield ? { recipeYield } : {}),
            times,
          },
      letsNome:
        letsResult.status === 'fulfilled'
          ? letsResult.value.letsCozinhaLets.nome
          : '',
      similarRecipes: similarRecipes.map(pickRecipeForCard),
      recommendedEbook:
        recommendedEbookResult.status === 'fulfilled' &&
        recommendedEbookResult.value
          ? pickEbookForCard(recommendedEbookResult.value)
          : null,
      ebookRecipes:
        ebookRecipesResult.status === 'fulfilled'
          ? ebookRecipesResult.value
          : [],
      exclusiveInstructions: isExclusive ? steps : [],
      asideData,
      ingredientsSource:
        ingredientsSource.status === 'fulfilled' ? ingredientsSource.value : '',
      stepsSource: stepsSource.status === 'fulfilled' ? stepsSource.value : '',
    },
    revalidate: getRecipeRevalidate({
      results: [
        letsResult,
        recipeSchemaResult,
        similarRecipesResult,
        recommendedEbookResult,
        asideDataResult,
        ingredientsSource,
        stepsSource,
        ebookRecipesResult,
      ],
      // Receita ainda não indexada não tem parecidas
      isComplete: isExclusive || similarRecipes.length > 0,
    }),
  };
};

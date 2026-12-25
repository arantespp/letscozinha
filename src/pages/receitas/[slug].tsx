import * as React from 'react';
import Head from 'next/head';
import type { GetStaticPaths, GetStaticProps } from 'next';
import { serialize } from 'next-mdx-remote-client/serialize';
import { Content } from 'src/components/Content';
import { CategoryTag } from 'src/components/CategoryTag';
import { JsonLd } from 'src/components/JsonLd';
import { LinkButton } from 'src/components/LinkButton';
import { Markdown } from 'src/components/Markdown';
import {
  getRecommendedEbook,
  getRecipe,
  getAllRecipes,
  getAllSimplifiedRecipes,
  searchSimilarRecipes,
} from 'src/cms/recipes';
import { USE_NATURALI } from 'src/cms/naturali';
import { pickEbookForCard, type EbookForCard } from 'src/cms/ebooks';
import { MarkdownAlternate } from 'src/components/MarkdownAlternate';
import { RecipeByline } from 'src/components/RecipeByline';
import { RecipeImages } from 'src/components/RecipeImages';
import { RecipeInstagramLinks } from 'src/components/RecipeInstagramLinks';
import { RecipeShare } from 'src/components/RecipeShare';
import { RecipesList } from 'src/components/RecipesList';
import { EmailSubscription } from 'src/components/EmailSubscription';
import { getLetsCozinhaLets } from 'src/cms/singleTypes';
import { getRecipeSchema } from 'src/methods/getRecipeSchema';
import { getMetaDescription } from 'src/methods/getMetaDescription';
import { getUrl } from 'src/methods/getUrl';
import { formatPrice } from 'src/methods/formatPrice';
import { remarkRecipeSteps } from 'src/methods/remarkRecipeSteps';
import { getNotFound } from 'src/methods/pageFailure';
import {
  getVisibleRecipe,
  isExclusiveRecipe as checkExclusiveRecipe,
  pickPublicRecipe,
  pickRecipeForCard,
  type PublicRecipe,
  type RecipeForCard,
} from 'src/methods/publicContent';
import { WEBSITE_NAME } from 'src/constants';
import { EbookCard } from 'src/components/EbookCard';
import { ExclusiveRecipePreview } from 'src/components/ExclusiveRecipePreview';
import { getAsideData, type AsideData } from 'src/methods/getAsideData';

type Props = {
  recipe: PublicRecipe;
  recipeSchema: Awaited<ReturnType<typeof getRecipeSchema>> | null;
  summary: {
    ingredientsCount: number;
    stepsCount: number;
    recipeYield?: string;
  } | null;
  letsNome: string;
  similarRecipes: RecipeForCard[];
  recommendedEbook: EbookForCard | null;
  exclusiveInstructions: string[];
  asideData: AsideData;
  receitaCompiledSource: string;
};

export default function RecipePage({
  recipe,
  recipeSchema,
  summary,
  letsNome,
  similarRecipes,
  recommendedEbook,
  exclusiveInstructions,
  receitaCompiledSource,
}: Props) {
  const isExclusiveRecipe = checkExclusiveRecipe(recipe);

  const images =
    recipe.imagens?.map((img, index) => ({
      ...img,
      alt:
        img.alternativeText ||
        img.alt ||
        (index === 0 ? recipe.nome : `${recipe.nome}, foto ${index + 1}`),
    })) || [];

  const breadcrumb = [
    { name: 'Home', href: '/' },
    { name: 'Receitas', href: '/receitas' },
    { name: recipe.nome },
  ];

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

      <Content
        title={recipe.nome}
        description={recipe.descricao}
        breadcrumb={breadcrumb}
      >
        <Content.Section variant="meta">
          <div className="space-y-sm">
            <RecipeByline
              author={letsNome}
              publishedAt={recipe.createdAt}
              updatedAt={recipe.updatedAt}
              ingredientsCount={summary?.ingredientsCount ?? 0}
              stepsCount={summary?.stepsCount ?? 0}
              recipeYield={summary?.recipeYield}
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
            <div className="flex flex-wrap items-center gap-x-md">
              <RecipeInstagramLinks instagram_posts={recipe.instagram_posts} />
              {!isExclusiveRecipe && images.length > 0 && (
                <a
                  href="#receita"
                  className="inline-flex items-center min-h-[44px] text-secondary font-medium"
                >
                  Ir para a receita
                </a>
              )}
            </div>
            {recipe.mostrar_ebook && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-sm">
                <p className="mb-0 text-text-light">
                  Receita completa no e-book{' '}
                  <strong className="text-text-dark">
                    {recipe.mostrar_ebook.titulo}
                  </strong>
                </p>
                <LinkButton
                  href={`/ebooks/${recipe.mostrar_ebook.slug}`}
                  className="min-h-[44px] px-md font-medium whitespace-nowrap"
                >
                  {recipe.mostrar_ebook.preco
                    ? `Ver e-book por ${formatPrice(recipe.mostrar_ebook.preco)}`
                    : 'Ver e-book'}
                </LinkButton>
              </div>
            )}
          </div>
        </Content.Section>

        {images.length > 0 && (
          <Content.Section variant="tight">
            <RecipeImages images={images} />
          </Content.Section>
        )}

        <Content.Section variant="content">
          <span id="receita" className="block scroll-mt-28" />
          {isExclusiveRecipe && recipe.mostrar_ebook ? (
            <ExclusiveRecipePreview
              instructions={exclusiveInstructions}
              ebook={recipe.mostrar_ebook}
              recipeName={recipe.nome}
            />
          ) : (
            <Markdown compiledSource={receitaCompiledSource} />
          )}
        </Content.Section>

        {!isExclusiveRecipe && (
          <Content.Section variant="tight">
            <RecipeShare recipe={recipe} />
          </Content.Section>
        )}

        {!isExclusiveRecipe && (
          <Content.Section variant="loose">
            <EmailSubscription />
          </Content.Section>
        )}

        {!isExclusiveRecipe && recommendedEbook && (
          <Content.Section variant="loose">
            <div>
              <h2 className="text-2xl md:text-3xl font-playfair text-text-strong mb-sm">
                Para você que ama cozinhar
              </h2>
              <p className="text-text-light mb-md leading-relaxed">
                Um e-book especialmente selecionado para complementar sua
                experiência com{' '}
                <strong className="text-text-dark">{recipe.nome}</strong>!
              </p>
              <EbookCard ebook={recommendedEbook} variant="featured" priority />
            </div>
          </Content.Section>
        )}

        {!isExclusiveRecipe && similarRecipes.length > 0 && (
          <Content.Section variant="loose">
            <div>
              <h2 className="text-2xl md:text-3xl font-playfair text-text-strong mb-sm">
                Confira também
              </h2>
              <RecipesList recipes={similarRecipes} />
            </div>
          </Content.Section>
        )}
      </Content>
    </>
  );
}

// O e-book já aparece no conteúdo, e um segundo disputaria a atenção com ele
RecipePage.asideSections = { featuredEbook: false };

export const getStaticPaths: GetStaticPaths = async () => {
  try {
    // No Strapi, getAllRecipes aquece o cache que getRecipe usa em cada página.
    const recipes = USE_NATURALI
      ? (await getAllSimplifiedRecipes()).allSimplifiedRecipes
      : (await getAllRecipes()).allRecipes;

    return {
      paths: recipes.map((recipe) => ({ params: { slug: recipe.slug } })),
      fallback: 'blocking',
    };
  } catch {
    return { paths: [], fallback: 'blocking' };
  }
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
  const { ingredients, sections, ...visible } = await getVisibleRecipe(recipe);
  const steps = sections.flatMap((section) => section.steps);

  const [
    letsResult,
    recipeSchemaResult,
    similarRecipesResult,
    recommendedEbookResult,
    asideDataResult,
    receitaSerializeResult,
  ] = await Promise.allSettled([
    getLetsCozinhaLets(),
    getRecipeSchema(recipe),
    isExclusive ? [] : searchSimilarRecipes({ recipe }),
    isExclusive ? null : getRecommendedEbook(recipe),
    getAsideData(),
    serialize({
      source: isExclusive ? '' : (recipe.receita ?? ''),
      options: { mdxOptions: { remarkPlugins: [remarkRecipeSteps] } },
    }),
  ]);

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
            ...visible,
          },
      letsNome:
        letsResult.status === 'fulfilled'
          ? letsResult.value.letsCozinhaLets.nome
          : '',
      similarRecipes:
        similarRecipesResult.status === 'fulfilled'
          ? similarRecipesResult.value.map(pickRecipeForCard)
          : [],
      recommendedEbook:
        recommendedEbookResult.status === 'fulfilled' &&
        recommendedEbookResult.value
          ? pickEbookForCard(recommendedEbookResult.value)
          : null,
      exclusiveInstructions: isExclusive ? steps : [],
      asideData,
      receitaCompiledSource:
        receitaSerializeResult.status === 'fulfilled' &&
        'compiledSource' in receitaSerializeResult.value
          ? receitaSerializeResult.value.compiledSource
          : '',
    },
    revalidate: 3600,
  };
};

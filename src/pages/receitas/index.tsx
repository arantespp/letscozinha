import * as React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import type { GetServerSideProps } from 'next';
import { Content } from 'src/components/Content';
import { RecipesList } from 'src/components/RecipesList';
import { Search } from 'src/components/Search';
import { getPageTitle } from 'src/methods/getPageTitle';
import { searchRecipes, getRecipesWithPagination } from 'src/cms/recipes';
import { MarkdownAlternate } from 'src/components/MarkdownAlternate';
import { setCdnCache, setUnavailable } from 'src/methods/httpCache';
import { parsePage } from 'src/methods/parsePage';
import {
  pickRecipeForCard,
  type RecipeForCard,
} from 'src/methods/publicContent';
import { getUrl } from 'src/methods/getUrl';
import { getAsideData, type AsideData } from 'src/methods/getAsideData';

const description =
  'Encontre todas as nossas receitas em um só lugar: busque pelo nome do prato ou por ingrediente e veja o modo de preparo.';

type Props = {
  recipes: RecipeForCard[];
  pagination: { page: number; pageCount: number } | null;
  searchQuery: string;
  asideData: AsideData;
  error: boolean;
};

export default function ReceitasPage({
  recipes,
  pagination,
  searchQuery,
  error,
}: Props) {
  const page = pagination?.page ?? 1;
  const title = getPageTitle(
    page > 1
      ? `Todas as Receitas: página ${page}`
      : 'Receitas: busque e descubra novos sabores'
  );
  const url = getUrl(page > 1 ? `/receitas?page=${page}` : '/receitas');

  return (
    <>
      <Head>
        <title>{title}</title>
        {searchQuery ? (
          <meta name="robots" content="noindex, follow" />
        ) : (
          <link rel="canonical" href={url} />
        )}
        <meta name="description" content={description} />
        <meta
          name="keywords"
          content="todas as receitas, buscar receitas, receitas por ingredientes, receitas rápidas"
        />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={url} />
        <meta property="og:type" content="website" />
        <meta
          property="og:image"
          content="https://www.letscozinha.com.br/opengraph-image.jpg"
        />
      </Head>
      <MarkdownAlternate path="/receitas" />

      <Content
        title="Encontre Receitas Deliciosas"
        breadcrumb={[
          { name: 'Home', href: '/' },
          { name: 'Receitas', href: '/receitas' },
        ]}
      >
        <Content.Section variant="tight">
          <div className="mb-lg md:mb-xl md:mt-sm">
            <Search />
          </div>

          {error ? (
            <div className="text-center">
              <h2 className="text-2xl md:text-3xl font-heading mb-md">Ops!</h2>
              <div className="bg-muted p-lg rounded-lg shadow-sm max-w-xl mx-auto">
                <p className="text-lg mb-sm">
                  Não conseguimos processar sua busca no momento.
                </p>
                <p className="text-text-light mb-lg">
                  Por favor, tente novamente mais tarde.
                </p>
                <Link
                  href="/receitas"
                  className="inline-flex items-center px-lg py-sm bg-primary text-text-dark rounded-full hover:bg-primary/80 transition-colors font-medium"
                >
                  Ver receitas recentes
                </Link>
              </div>
            </div>
          ) : recipes.length === 0 && searchQuery ? (
            <div className="text-center">
              <h2 className="text-2xl md:text-3xl font-heading mb-md">
                Resultados da busca
              </h2>
              <div className="bg-muted p-lg rounded-lg shadow-sm mx-auto">
                <p className="text-lg mb-md">
                  Não encontramos receitas para "{searchQuery}"
                </p>
                <p className="text-text-light mb-lg">
                  Tente outra busca ou explore nossas categorias
                </p>
                <Link
                  href="/receitas"
                  className="inline-flex items-center px-lg py-sm bg-primary text-text-dark rounded-full hover:bg-primary/80 transition-colors font-medium"
                >
                  Ver todas as receitas
                </Link>
              </div>
            </div>
          ) : (
            <RecipesList
              recipes={recipes}
              pagination={
                pagination
                  ? { ...pagination, basePath: '/receitas' }
                  : undefined
              }
              firstRecipePriority
              addCarouselSchema={!searchQuery}
              variant="compact"
            />
          )}

          <p className="mt-lg text-center">
            <Link
              href="/receitas/todas-as-receitas"
              className="inline-flex items-center min-h-[44px]"
            >
              Ver a lista completa de receitas
            </Link>
          </p>
        </Content.Section>
      </Content>
    </>
  );
}

export const getServerSideProps: GetServerSideProps<Props> = async ({
  query,
  res,
}) => {
  const search = typeof query.search === 'string' ? query.search.trim() : '';
  const page = parsePage(query.page);

  if (page === null) {
    return { notFound: true };
  }

  const [dataResult, asideDataResult] = await Promise.allSettled([
    search ? searchRecipes({ search }) : getRecipesWithPagination({ page }),
    getAsideData(),
  ]);

  const asideData =
    asideDataResult.status === 'fulfilled'
      ? asideDataResult.value
      : {
          featuredEbook: null,
          letsProfile: null,
          categoriesWithCounts: [],
          siteDescricao: null,
        };

  if (dataResult.status === 'rejected') {
    setUnavailable(res);

    return {
      props: {
        recipes: [],
        pagination: null,
        searchQuery: search,
        error: true,
        asideData,
      },
    };
  }

  const { data, meta } = dataResult.value;

  if (!search && page > 1 && data.length === 0) {
    return { notFound: true };
  }

  // A busca responde vazio quando falha, e um aside vazio também indica falha:
  // nenhum dos dois pode ficar na CDN
  if (!search && data.length > 0 && asideData.categoriesWithCounts.length > 0) {
    setCdnCache(res);
  }

  return {
    props: {
      recipes: data.map(pickRecipeForCard),
      pagination: search
        ? null
        : { page, pageCount: meta?.pagination.pageCount ?? 1 },
      searchQuery: search,
      error: false,
      asideData,
    },
  };
};

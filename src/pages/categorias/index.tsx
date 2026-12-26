import Head from 'next/head';
import type { GetStaticProps } from 'next';
import { CategoriesList } from 'src/components/CategoriesList';
import { getPageTitle } from 'src/methods/getPageTitle';
import { MarkdownAlternate } from 'src/components/MarkdownAlternate';
import { getRevalidate } from 'src/methods/pageFailure';
import { getUrl } from 'src/methods/getUrl';
import {
  getAsideData,
  type AsideData,
  type CategoryWithCount,
} from 'src/methods/getAsideData';

type Props = {
  categoriesWithCounts: CategoryWithCount[];
  asideData: AsideData;
};

export default function CategoriesPage({ categoriesWithCounts }: Props) {
  return (
    <>
      <Head>
        <title>{getPageTitle('Categorias de Receitas')}</title>
        <meta
          name="description"
          content="Receitas do Lets Cozinha por categoria: bolos, massas, saladas, sobremesas, pratos principais e mais. Escolha uma e veja o passo a passo."
        />
        <meta
          name="keywords"
          content="categorias, tipos de receitas, categorias de receitas"
        />
        <link rel="canonical" href={getUrl('/categorias')} />
        <meta
          property="og:title"
          content={getPageTitle('Categorias de Receitas')}
        />
        <meta
          property="og:description"
          content="Receitas do Lets Cozinha por categoria: bolos, massas, saladas, sobremesas, pratos principais e mais. Escolha uma e veja o passo a passo."
        />
        <meta property="og:url" content={getUrl('/categorias')} />
        <meta property="og:type" content="website" />
        <meta
          property="og:image"
          content="https://www.letscozinha.com.br/opengraph-image.jpg"
        />
      </Head>
      <MarkdownAlternate path="/categorias" />

      <div className="py-lg">
        <header className="mb-lg text-center md:text-left">
          <h1 className="text-3xl md:text-4xl font-heading mb-sm">
            Categorias de Receitas
          </h1>
          <p className="text-text-light text-base md:text-lg leading-relaxed md:max-w-3xl">
            Explore nossa coleção de receitas organizadas por categorias e
            encontre a inspiração perfeita para sua próxima refeição.
          </p>
        </header>

        <div className="mb-2xl">
          <CategoriesList
            displayStyle="featured"
            categories={categoriesWithCounts}
          />
        </div>
      </div>
    </>
  );
}

// A página já é a lista de categorias
CategoriesPage.asideSections = false as const;

export const getStaticProps: GetStaticProps<Props> = async () => {
  // getAsideData não lança: em falha do CMS, a lista de categorias vem vazia
  const asideData = await getAsideData();
  const [categoriesResult] = await Promise.allSettled([
    asideData.categoriesWithCounts.length > 0
      ? asideData.categoriesWithCounts
      : Promise.reject(new Error('Nenhuma categoria retornada pelo CMS')),
  ]);

  return {
    props: {
      categoriesWithCounts: asideData.categoriesWithCounts,
      asideData,
    },
    revalidate: getRevalidate([categoriesResult]),
  };
};

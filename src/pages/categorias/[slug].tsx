import Head from 'next/head';
import Image from 'next/image';
import type { GetStaticPaths, GetStaticProps } from 'next';
import { Breadcrumbs } from 'src/components/Breadcrumbs';
import { RecipesList } from 'src/components/RecipesList';
import {
  getCategory,
  getAllCategories,
  type Category,
} from 'src/cms/categories';
import { getPageTitle } from 'src/methods/getPageTitle';
import { MarkdownAlternate } from 'src/components/MarkdownAlternate';
import { getCategoryRecipes } from 'src/methods/getCategoryRecipes';
import { getCategoryTitle } from 'src/methods/getCategoryTitle';
import { getNotFound, getRevalidate } from 'src/methods/pageFailure';
import type { RecipeForCard } from 'src/methods/publicContent';
import { getUrl } from 'src/methods/getUrl';
import { getAsideData, type AsideData } from 'src/methods/getAsideData';

type Props = {
  category: Category;
  recipes: RecipeForCard[];
  asideData: AsideData;
};

export default function CategoryPage({ category, recipes }: Props) {
  const heading = getCategoryTitle({
    nome: category.nome,
    count: recipes.length,
  });
  const title = getPageTitle(heading);
  const description =
    category.meta_descricao ||
    `${heading} com ingredientes e modo de preparo no Lets Cozinha.`;

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={getUrl(`/categorias/${category.slug}`)} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta
          property="og:url"
          content={getUrl(`/categorias/${category.slug}`)}
        />
        <meta property="og:type" content="website" />
        <meta
          property="og:image"
          content={
            category.imagens?.[0]?.url ||
            recipes[0]?.imagens?.[0]?.url ||
            getUrl('/opengraph-image.jpg')
          }
        />
      </Head>
      <MarkdownAlternate path={`/categorias/${category.slug}`} />

      <div className="flex flex-col">
        <Breadcrumbs
          items={[
            { name: 'Home', href: '/' },
            { name: 'Categorias', href: '/categorias' },
            {
              name: category.nome,
              href: `/categorias/${category.slug}`,
            },
          ]}
        />

        <div className="mt-md mb-xl">
          <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-primary/10 to-accent/5 p-lg">
            <div className="flex flex-col md:flex-row gap-lg items-center">
              <div className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center text-4xl font-heading shrink-0">
                {category.imagens?.[0] ? (
                  <div className="relative w-full h-full rounded-full overflow-hidden">
                    <Image
                      src={category.imagens[0].url}
                      alt={category.nome}
                      fill
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <span>{category.nome.charAt(0)}</span>
                )}
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-heading mb-sm">
                  {category.nome}
                </h1>
                {category.meta_descricao && (
                  <p className="mb-0 text-text-light leading-relaxed">
                    {category.meta_descricao}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <section>
          <h2 className="text-2xl md:text-3xl font-heading mb-md">{heading}</h2>
          <RecipesList addCarouselSchema recipes={recipes} variant="compact" />
        </section>
      </div>
    </>
  );
}

export const getStaticPaths: GetStaticPaths = async () => {
  try {
    const { allCategories } = await getAllCategories();
    return {
      paths: allCategories.map((cat) => ({ params: { slug: cat.slug } })),
      fallback: 'blocking',
    };
  } catch {
    return { paths: [], fallback: 'blocking' };
  }
};

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const slug = params?.slug as string;

  const [categoryResult, asideDataResult] = await Promise.allSettled([
    getCategory({ slug }),
    getAsideData(),
  ]);

  const category =
    categoryResult.status === 'fulfilled' ? categoryResult.value : null;

  if (!category) {
    return getNotFound(categoryResult);
  }

  const [recipesResult] = await Promise.allSettled([
    getCategoryRecipes(category.documentId),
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

  return {
    props: {
      category,
      recipes: recipesResult.status === 'fulfilled' ? recipesResult.value : [],
      asideData,
    },
    revalidate: getRevalidate([recipesResult]),
  };
};

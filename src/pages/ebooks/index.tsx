import Head from 'next/head';
import type { GetStaticProps } from 'next';
import { Content } from 'src/components/Content';
import { EbookCard } from 'src/components/EbookCard';
import { MarkdownAlternate } from 'src/components/MarkdownAlternate';
import {
  getAllEbooks,
  pickEbookForCard,
  type EbookForCard,
} from 'src/cms/ebooks';
import { getPageTitle } from 'src/methods/getPageTitle';
import { sortEbooksBySeason } from 'src/methods/sortEbooksBySeason';
import { getRevalidate } from 'src/methods/pageFailure';
import { getUrl } from 'src/methods/getUrl';
import { getAsideData, type AsideData } from 'src/methods/getAsideData';

const title = getPageTitle('E-books de Receitas em PDF');
const description =
  'Transforme sua cozinha com nossos e-books exclusivos. Receitas especiais, técnicas profissionais e dicas culinárias para elevar suas habilidades na cozinha.';

type Props = {
  ebooks: EbookForCard[];
  asideData: AsideData;
};

export default function EbooksPage({ ebooks }: Props) {
  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta
          name="keywords"
          content="ebooks, livros de receitas, culinária digital, receitas especiais"
        />
        <link rel="canonical" href={getUrl('/ebooks')} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={getUrl('/ebooks')} />
        <meta property="og:type" content="website" />
        <meta
          property="og:image"
          content="https://www.letscozinha.com.br/opengraph-image.jpg"
        />
      </Head>
      <MarkdownAlternate path="/ebooks" />

      <Content
        title="E-books Lets Cozinha"
        description="Transforme sua cozinha com nossos e-books exclusivos."
        breadcrumb={[
          { name: 'Home', href: '/' },
          { name: 'E-books', href: '/ebooks' },
        ]}
      >
        <Content.Section variant="list">
          {ebooks.length === 0 ? (
            <div className="text-center py-xl">
              <h2 className="text-2xl font-heading mb-md">
                Nenhum e-book encontrado
              </h2>
              <p className="text-text-light">
                Não há e-books disponíveis no momento. Volte em breve!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-lg">
              {ebooks.map((ebook, index) => (
                <EbookCard
                  key={ebook.documentId}
                  ebook={ebook}
                  priority={index < 3}
                  variant={index === 0 ? 'featured' : 'default'}
                  showPrice
                />
              ))}
            </div>
          )}
        </Content.Section>
      </Content>
    </>
  );
}

export const getStaticProps: GetStaticProps<Props> = async () => {
  const [ebooksResult, asideDataResult] = await Promise.allSettled([
    getAllEbooks(),
    getAsideData(),
  ]);

  const ebooks =
    ebooksResult.status === 'fulfilled'
      ? sortEbooksBySeason(ebooksResult.value.allEbooks, new Date()).map(
          pickEbookForCard
        )
      : [];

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
    props: { ebooks, asideData },
    revalidate: getRevalidate([ebooksResult]),
  };
};

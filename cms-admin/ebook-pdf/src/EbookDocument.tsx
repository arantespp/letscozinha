import { Document } from '@react-pdf/renderer';
import { AuthorPage } from './pages/AuthorPage';
import { ChapterPage } from './pages/ChapterPage';
import { CopyrightPage } from './pages/CopyrightPage';
import { CoverPage } from './pages/CoverPage';
import { FinalMessagePage } from './pages/FinalMessagePage';
import { FinalPage } from './pages/FinalPage';
import { ImportantInfoPage } from './pages/ImportantInfoPage';
import { RecipePage } from './pages/RecipePage';
import { RecommendedEbooksPage } from './pages/RecommendedEbooksPage';
import { SummaryPage } from './pages/SummaryPage';
import { TextPage } from './pages/TextPage';
import type { Ebook, Secao, Summary } from './types';

const SectionPage = (props: {
  ebook: Ebook;
  section: Secao;
  found: Summary;
}) => {
  const { section, ...rest } = props;

  switch (section.tipo) {
    case 'receita':
      return <RecipePage {...rest} section={section} />;
    case 'capitulo':
      return <ChapterPage {...rest} section={section} />;
    case 'texto':
      return <TextPage {...rest} section={section} />;
  }
};

/** O e-book inteiro, da capa aos contatos. */
export const EbookDocument = ({
  ebook,
  summary,
  found,
}: {
  ebook: Ebook;
  /** O índice a imprimir */
  summary: Summary;
  /** Recebe a página de cada seção enquanto elas são desenhadas */
  found: Summary;
}) => (
  <Document
    title={ebook.titulo}
    author={ebook.autora.nome}
    creator="Lets Cozinha"
    language="pt-BR"
  >
    <CoverPage ebook={ebook} />
    <CopyrightPage ebook={ebook} />
    <AuthorPage ebook={ebook} />
    <ImportantInfoPage ebook={ebook} />
    <SummaryPage ebook={ebook} summary={summary} />
    {ebook.secoes.map((section, index) => (
      <SectionPage key={index} ebook={ebook} section={section} found={found} />
    ))}
    <FinalMessagePage ebook={ebook} />
    <RecommendedEbooksPage ebook={ebook} />
    <FinalPage ebook={ebook} />
  </Document>
);

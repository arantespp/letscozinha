import { Image, Link, Text, View } from '@react-pdf/renderer';
import { Markdown } from '../Markdown';
import { ArrowRightIcon } from '../icons';
import { BasePage, PageTitle, type Props } from '../layout';
import { THEME } from '../theme';
import type { Recomendado } from '../types';

/** Outros e-books, dois por página. */
export const RecommendedEbooksPage = (props: Props) => {
  const { ebook } = props;

  if (!ebook.recomendados || ebook.recomendados.length === 0) {
    return null;
  }

  const recommendedEbooks = ebook.recomendados;
  const pages: Recomendado[][] = [];
  for (let i = 0; i < recommendedEbooks.length; i += 2) {
    pages.push(recommendedEbooks.slice(i, i + 2));
  }

  const EbookCard = ({
    recommendedEbook,
  }: {
    recommendedEbook: Recomendado;
  }) => {
    const coverImage = recommendedEbook.imagem;

    const { descricao } = recommendedEbook;

    const ebookUrl = `https://www.letscozinha.com.br/ebooks/${recommendedEbook.slug}`;

    return (
      <View
        style={{
          width: '100%',
          display: 'flex',
          flexDirection: 'row',
          justifyContent: 'flex-start',
          gap: THEME.spacing['xl'],
        }}
      >
        <View
          style={{
            height: '100%',
            width: '60vw',
          }}
        >
          {coverImage ? <Image src={coverImage} /> : <Text>E-book</Text>}
        </View>

        <View
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {descricao && (
            <View
              style={{
                maxHeight: '30vh',
                overflow: 'hidden',
              }}
            >
              <Text
                style={{
                  fontFamily: THEME.fonts.body,
                  color: THEME.colors.textLight,
                  textOverflow: 'ellipsis',
                }}
              >
                <Markdown bodyFontSize={THEME.fontSize.sm}>
                  {descricao}
                </Markdown>
              </Text>
            </View>
          )}

          <Link
            src={ebookUrl}
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'flex-end',
              fontStyle: 'italic',
              marginTop: THEME.spacing.sm,
              alignSelf: 'flex-end',
              color: THEME.colors.textLight,
              fontSize: THEME.fontSize.sm,
            }}
          >
            <Text>Clique aqui para saber mais</Text>
            <ArrowRightIcon
              size={THEME.fontSize.lg}
              color={THEME.colors.primary}
            />
          </Link>
        </View>
      </View>
    );
  };

  return (
    <>
      {pages.map((pageEbooks, pageIndex) => (
        <BasePage key={`recommended-${pageIndex}`} ebook={ebook}>
          <View
            style={{
              height: '99vh',
              padding: THEME.spacing['4xl'],
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'stretch',
              justifyContent: 'flex-start',
            }}
          >
            <PageTitle
              small
              title={
                pageIndex === 0
                  ? 'Conheça nossos outros e-books'
                  : 'Mais e-books recomendados'
              }
            />

            <View
              style={{
                marginTop: THEME.spacing['sm'],
                height: '73vh',
              }}
            >
              <View
                style={{
                  width: '100%',
                  gap: THEME.spacing['2xl'],
                }}
              >
                {pageEbooks.map((recommendedEbook, index) => (
                  <EbookCard
                    key={`${pageIndex}-${index}`}
                    recommendedEbook={recommendedEbook}
                  />
                ))}
              </View>
            </View>
          </View>
        </BasePage>
      ))}
    </>
  );
};

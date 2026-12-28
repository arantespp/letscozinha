import { Image, StyleSheet, Text, View } from '@react-pdf/renderer';
import {
  HeaderOrnament,
  BasePage,
  Footer,
  SummaryEntry,
  type Props,
} from '../layout';
import { getChapterPhotos } from '../mosaics';
import { THEME } from '../theme';
import type { Capitulo, Summary } from '../types';

type ChapterSectionPageProps = {
  section: Capitulo;
  found: Summary;
} & Props;

/**
 * Chapter page component that showcases recipes with visual collage
 * Follows Laws of UX - uses Aesthetic-Usability Effect and Visual Hierarchy
 * Applies Law of Proximity to group chapter title with recipe previews
 */
/** Abertura de capítulo, com fotos das receitas dele. */
export const ChapterPage = (props: ChapterSectionPageProps) => {
  const chapterImages = getChapterPhotos(props.ebook, props.section);

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'flex-start',
      paddingTop: THEME.spacing['5xl'],
    },
    titleContainer: {
      marginBottom: THEME.spacing['xl'],
      alignItems: 'center',
      maxWidth: '75%',
    },
    chapterTitle: {
      fontFamily: THEME.fonts.heading,
      fontSize: THEME.fontSize['4xl'],
      fontWeight: 700,
      color: THEME.colors.textDark,
      textAlign: 'center',
      marginBottom: THEME.spacing.sm,
    },
    description: {
      fontFamily: THEME.fonts.body,
      fontSize: THEME.fontSize.lg,
      color: THEME.colors.textLight,
      textAlign: 'center',
      maxWidth: '75%',
    },
    imageCollage: {
      width: '100%',
      height: '50%',
      display: 'flex',
      flexDirection: 'row',
      flexWrap: 'nowrap',
      justifyContent: 'center',
      marginTop: THEME.spacing['2xl'],
    },
    imageItem: {
      objectFit: 'cover',
    },
  });
  return (
    <BasePage ebook={props.ebook}>
      <SummaryEntry
        found={props.found}
        title={props.section.titulo}
        isChapter
      />
      <View style={styles.container} id={props.section.titulo}>
        <Text
          style={{
            fontSize: THEME.fontSize.lg,
            marginBottom: THEME.spacing.md,
            color: THEME.colors.textLight,
            fontStyle: 'italic',
          }}
        >
          Capítulo
        </Text>
        <View style={styles.titleContainer}>
          <Text style={styles.chapterTitle}>{props.section.titulo}</Text>
          <HeaderOrnament justifyContent="center" />
        </View>
        {props.section.descricao && (
          <Text style={styles.description}>{props.section.descricao}</Text>
        )}
        {chapterImages.length > 0 && (
          <View style={styles.imageCollage}>
            {chapterImages.map((imageUrl, index) => (
              <Image
                key={`chapter-image-${index}`}
                src={imageUrl}
                style={[styles.imageItem]}
              />
            ))}
          </View>
        )}
      </View>
      <Footer ebook={props.ebook} />
    </BasePage>
  );
};

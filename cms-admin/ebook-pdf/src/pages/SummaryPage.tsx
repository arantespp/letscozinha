import { Link, StyleSheet, Text, View } from '@react-pdf/renderer';
import { CrownIcon } from '../icons';
import { BasePage, PageTitle, type Props } from '../layout';
import { BONUS_COLORS, THEME } from '../theme';
import type { Ebook, Summary } from '../types';

/** Índice, com um link para cada seção. */
export const SummaryPage = ({
  ebook,
  summary,
}: {
  ebook: Ebook;
  summary: Summary;
} & Props) => {
  const styles = StyleSheet.create({
    container: {
      paddingHorizontal: THEME.spacing['4xl'],
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
    },
    sectionList: {
      display: 'flex',
      flexDirection: 'column',
      gap: THEME.spacing.xs,
    },
    chapterItem: {
      display: 'flex',
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: THEME.spacing.sm,
      textDecoration: 'none',
      // marginTop: THEME.spacing.sm,
    },
    chapterPageNumber: {
      fontFamily: THEME.fonts.heading,
      fontSize: THEME.fontSize['3xl'],
      color: THEME.colors.primary,
      fontWeight: 700,
      textAlign: 'right',
      minWidth: 30,
      maxWidth: 30,
    },
    chapterDivider: {
      width: 3,
      height: 30,
      backgroundColor: THEME.colors.primary,
      borderRadius: THEME.radius,
      marginHorizontal: THEME.spacing.md,
    },
    chapterTitle: {
      fontFamily: THEME.fonts.heading,
      fontSize: THEME.fontSize['xl'],
      color: THEME.colors.textDark,
      fontWeight: 700,
      letterSpacing: 0.5,
    },
    recipeItem: {
      display: 'flex',
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: THEME.spacing.sm,
      textDecoration: 'none',
    },
    recipePageNumber: {
      fontFamily: THEME.fonts.heading,
      fontSize: THEME.fontSize['xl'],
      color: THEME.colors.textDark,
      fontWeight: 700,
      textAlign: 'right',
      minWidth: 30,
      maxWidth: 30,
    },
    recipeDivider: {
      width: 2,
      height: 20,
      backgroundColor: THEME.colors.textLight,
      borderRadius: THEME.radius,
      marginHorizontal: THEME.spacing.md,
    },
    recipeTitle: {
      fontFamily: THEME.fonts.body,
      fontSize: THEME.fontSize.md,
      color: THEME.colors.textDark,
    },
    bonusRecipeTitle: {
      fontFamily: THEME.fonts.body,
      fontSize: THEME.fontSize.md,
      color: BONUS_COLORS.darkGold,
      marginLeft: THEME.spacing.sm,
    },
  });

  return (
    <BasePage ebook={ebook}>
      <View fixed style={{ paddingVertical: THEME.spacing['2xl'] }} />
      <View style={styles.container} id="summary">
        <PageTitle title="Índice" />
        <View style={styles.sectionList}>
          {summary.map((section, index) => {
            const title = section.isBonus
              ? `${section.title} (bônus)`
              : section.title;
            if (section.isChapter) {
              const marginTop = index === 0 ? 0 : THEME.spacing.lg;

              return (
                <Link
                  src={`#${section.title}`}
                  key={`chapter-${index}`}
                  style={[styles.chapterItem, { marginTop }]}
                >
                  <Text style={styles.chapterPageNumber}>
                    {section.pageNumber}
                  </Text>
                  <View style={styles.chapterDivider} />
                  <Text style={styles.chapterTitle}>{title}</Text>
                </Link>
              );
            }
            return (
              <Link
                src={`#${section.title}`}
                key={`recipe-${index}`}
                style={[styles.recipeItem]}
              >
                <Text style={styles.recipePageNumber}>
                  {section.pageNumber}
                </Text>
                <View style={styles.recipeDivider} />
                {section.isBonus && (
                  <CrownIcon
                    size={THEME.fontSize['xl']}
                    color={BONUS_COLORS.darkGold}
                  />
                )}
                <Text
                  style={
                    section.isBonus
                      ? styles.bonusRecipeTitle
                      : styles.recipeTitle
                  }
                >
                  {title}
                </Text>
              </Link>
            );
          })}
        </View>
      </View>
      <View fixed style={{ paddingVertical: THEME.spacing['xl'] }} />
    </BasePage>
  );
};

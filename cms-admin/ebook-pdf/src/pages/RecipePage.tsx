import { Image, Link, StyleSheet, Text, View } from '@react-pdf/renderer';
import { Markdown } from '../Markdown';
import { CrownIcon, SummaryIcon } from '../icons';
import { BasePage, Footer, SummaryEntry, type Props } from '../layout';
import { BONUS_COLORS, LOGO, THEME } from '../theme';
import type { ReceitaComCores, Summary } from '../types';

type RecipeSectionPageProps = {
  section: ReceitaComCores;
  found: Summary;
} & Props;

/** Quanto maior o nome, ou a palavra mais longa dele, menor a letra. */
const getTitleFontSize = (nome: string) => {
  const longestWord = Math.max(...nome.split(' ').map((word) => word.length));

  // Panetone/Chocotone
  if (longestWord >= 15) return THEME.fontSize['2xl'];
  // Creme de mandioquinha; Rocambole de carne recheado com espinafre
  if (longestWord >= 12 || nome.length >= 41) return THEME.fontSize['3xl'];
  // Bolo gelado com frutas
  if (longestWord >= 10 || nome.length >= 22) return THEME.fontSize['4xl'];

  return THEME.fontSize['5xl'];
};

/** Uma receita, com as cores tiradas da foto dela. */
export const RecipePage = (props: RecipeSectionPageProps) => {
  const recipe = props.section;

  const isBonus = props.section.bonus || false;

  const heroTitleFontSize = getTitleFontSize(recipe.nome);

  const styles = StyleSheet.create({
    headerContainer: {
      backgroundColor:
        (isBonus ? BONUS_COLORS.gold : recipe.cores?.clara) ||
        THEME.colors.primary,
      paddingVertical: THEME.spacing.sm,
      paddingHorizontal: THEME.spacing['4xl'],
      marginBottom: THEME.spacing['xl'],
      borderBottomRightRadius: THEME.radius,
      borderBottomLeftRadius: THEME.radius,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'relative',
    },
    headerTitle: {
      fontFamily: THEME.fonts.heading,
      fontSize: THEME.fontSize['lg'],
      color: THEME.colors.textDark,
      fontStyle: 'italic',
      flex: 1,
    },
    summaryIconContainer: {
      width: 40,
      height: 40,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column',
      textDecoration: 'none',
    },
    summaryText: {
      fontFamily: THEME.fonts.body,
      fontSize: 7,
      color: THEME.colors.textDark,
      marginBottom: 0,
    },
    heroContainer: {
      paddingRight: THEME.spacing['2xl'],
      display: 'flex',
      flexDirection: 'row-reverse',
      marginBottom: THEME.spacing['xl'],
    },
    heroTitleContainer: {
      flex: 1,
      justifySelf: 'center',
      alignSelf: 'center',
      paddingLeft: THEME.spacing['lg'],
    },
    heroTitle: {
      fontFamily: THEME.fonts.heading,
      fontSize: heroTitleFontSize,
      fontWeight: 700,
      color: isBonus ? BONUS_COLORS.darkGold : recipe.cores?.escura,
    },
    heroImage: {
      width: '49vw',
      height: `40vw`,
      objectFit: 'cover',
      borderTopRightRadius: THEME.radius,
      borderBottomRightRadius: THEME.radius,
    },
    recipeContent: {
      paddingHorizontal: THEME.spacing['4xl'],
      flex: 1,
    },
  });

  const recipeNameWithBonus = isBonus ? `${recipe.nome} (bônus)` : recipe.nome;

  const Header = () => {
    return (
      <View fixed style={styles.headerContainer}>
        {isBonus && (
          <View
            style={{
              position: 'absolute',
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              left: 0,
              top: 0,
              height: '100%',
              width: 100,
            }}
          >
            <CrownIcon size={32} color={BONUS_COLORS.darkGold} />
          </View>
        )}
        <Text style={styles.headerTitle}>{recipeNameWithBonus}</Text>
        <Link src="#summary" style={styles.summaryIconContainer}>
          <Text style={styles.summaryText}>Índice</Text>
          <SummaryIcon />
        </Link>
      </View>
    );
  };

  const Hero = () => {
    const url = recipe.fotos[0] || LOGO;
    return (
      <View style={styles.heroContainer} id={recipe.nome}>
        <View style={styles.heroTitleContainer}>
          <Text style={styles.heroTitle}>{recipe.nome}</Text>
        </View>
        <Image style={styles.heroImage} src={url} />
      </View>
    );
  };

  const RecipeContent = () => {
    return (
      <View style={styles.recipeContent}>
        <Markdown
          headerColor={isBonus ? BONUS_COLORS.darkGold : recipe.cores?.escura}
          bodyFontSize={THEME.fontSize.lg}
        >
          {recipe.receita}
        </Markdown>
      </View>
    );
  };
  return (
    <BasePage {...props}>
      <SummaryEntry found={props.found} title={recipe.nome} isBonus={isBonus} />
      <Header />
      <Hero />
      <RecipeContent />
      <Footer {...props} />
    </BasePage>
  );
};

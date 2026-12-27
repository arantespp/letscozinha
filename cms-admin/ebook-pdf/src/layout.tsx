import { Image, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import React from 'react';
import { baseStyles } from './Markdown';
import { LOGO, THEME } from './theme';
import type { Ebook, Summary } from './types';

export type Props = {
  ebook: Ebook;
  children?: React.ReactNode;
};

/** Traço dourado sob os títulos. */
export const HeaderOrnament = ({
  justifyContent,
}: {
  justifyContent?: 'flex-start' | 'center' | 'flex-end';
}) => {
  return (
    <View
      style={{
        width: '100%',
        height: 4,
        display: 'flex',
        flexDirection: 'row',
        justifyContent,
        marginTop: THEME.spacing.md,
      }}
    >
      <View
        style={{
          width: '48',
          height: '100%',
          backgroundColor: THEME.colors.primary,
          borderRadius: THEME.radius,
        }}
      />
    </View>
  );
};

/** Página A4 com o logo em marca-d'água. */
export const BasePage = (props: Props) => {
  const BackgroundLogo = () => {
    return (
      <Image
        fixed
        src={LOGO}
        style={{
          position: 'absolute',
          bottom: '5%',
          left: '30%',
          width: '100%',
          opacity: 0.075,
          zIndex: 0,
        }}
      />
    );
  };

  return (
    <Page
      size="A4"
      style={{
        backgroundColor: THEME.colors.neutral,
        fontFamily: THEME.fonts.body,
      }}
    >
      <BackgroundLogo />
      {props.children}
    </Page>
  );
};

/** Logo e nome do site. */
export const LogoContainer = () => {
  return (
    <View
      style={{
        height: '12%',
        width: '100%',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: THEME.spacing.sm,
      }}
    >
      <Image
        src={LOGO}
        style={{
          height: '70%',
          objectFit: 'contain',
        }}
      />
      <Text
        style={{
          fontFamily: THEME.fonts.heading,
          fontSize: THEME.fontSize['2xl'],
          color: THEME.colors.textDark,
        }}
      >
        Lets Cozinha
      </Text>
    </View>
  );
};

/** Título do e-book, menor quando as palavras são longas. */
export const EbookTitle = (props: Props & { color?: string }) => {
  const titleFontSize = (() => {
    const maxWordLength = Math.max(
      ...props.ebook.titulo.split(' ').map((word) => word.length)
    );

    const titleLength = props.ebook.titulo.length;

    if (maxWordLength > 12) {
      return THEME.fontSize['4xl'];
    }

    if (maxWordLength > 10) {
      return THEME.fontSize['5xl'];
    }

    /**
     * Receitas de Inverno
     */
    if (titleLength >= 19) {
      return THEME.fontSize['5xl'];
    }

    return THEME.fontSize['6xl'];
  })();

  return (
    <View style={{ width: '100%' }}>
      <Text
        style={{
          fontFamily: THEME.fonts.heading,
          fontSize: titleFontSize,
          fontWeight: 700,
          color: props.color || THEME.colors.textDark,
          textAlign: 'center',
          marginBottom: THEME.spacing.sm,
        }}
      >
        {props.ebook.titulo}
      </Text>
      <HeaderOrnament justifyContent="center" />
    </View>
  );
};

/** Subtítulo do e-book. */
export const EbookSubtitle = (props: Props) => {
  return (
    <Text
      style={{
        fontFamily: THEME.fonts.body,
        fontSize: THEME.fontSize['xl'],
        fontStyle: 'italic',
        color: THEME.colors.textLight,
        textAlign: 'center',
        marginTop: THEME.spacing.md,
      }}
    >
      {props.ebook.subtitulo || 'Coletânea de Receitas Selecionadas'}
    </Text>
  );
};

/** Nome da autora. */
export const Signature = (props: Props) => {
  return (
    <Text
      style={{
        fontFamily: THEME.fonts.body,
        fontSize: THEME.fontSize['md'],
        color: THEME.colors.textLight,
      }}
    >
      {props.ebook.autora.nome}
    </Text>
  );
};

/** "por", seguido do nome da autora. */
export const WrittenBy = (props: Props) => {
  return (
    <Text
      style={{
        ...baseStyles.small,
        fontSize: THEME.fontSize.md,
      }}
    >
      por <Signature {...props} />
    </Text>
  );
};

/** Página com o título no alto e um rodapé livre; abre e fecha o e-book. */
export const InfoPage = (props: Props) => {
  return (
    <BasePage {...props}>
      <View
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          justifyContent: 'space-between',
          paddingVertical: THEME.spacing['2xl'],
        }}
      >
        <View
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: THEME.spacing.lg,
            paddingHorizontal: THEME.spacing['2xl'],
            width: '65%',
            alignSelf: 'center',
          }}
        >
          <LogoContainer />
          <EbookTitle {...props} />
          <EbookSubtitle {...props} />
          <WrittenBy {...props} />
        </View>
        {props.children}
      </View>
    </BasePage>
  );
};

/** Título de uma página de texto. */
export const PageTitle = (props: { title: string; small?: boolean }) => {
  return (
    <View
      style={{
        marginBottom: props.small ? THEME.spacing.xl : THEME.spacing['2xl'],
      }}
    >
      <Text
        style={{
          fontFamily: THEME.fonts.heading,
          fontSize: props.small ? THEME.fontSize['2xl'] : THEME.fontSize['4xl'],
          fontWeight: 700,
          color: THEME.colors.textDark,
        }}
      >
        {props.title}
      </Text>
      <HeaderOrnament justifyContent="flex-start" />
    </View>
  );
};

/** Número da página, repetido em todas as da seção. */
export const Footer = (props: Props) => {
  const styles = StyleSheet.create({
    footer: {
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: THEME.spacing.sm,
    },
    line: {
      borderTopWidth: 3,
      borderTopColor: THEME.colors.muted,
      width: 36,
    },
    text: {
      ...baseStyles.small,
      paddingTop: THEME.spacing.md,
    },
  });

  return (
    <View fixed style={styles.footer}>
      <View style={styles.line} />
      <Text style={styles.text} render={({ pageNumber }) => pageNumber} />
    </View>
  );
};

/**
 * Registra no índice a página em que a seção caiu. O react-pdf só sabe o número
 * dela ao desenhar, por isso o e-book é desenhado duas vezes (`render.tsx`).
 */
export const SummaryEntry = ({
  found,
  title,
  isBonus = false,
  isChapter,
}: {
  found: Summary;
  title: string;
  isBonus?: boolean;
  isChapter?: boolean;
}) => (
  <View
    render={({ pageNumber }) => {
      if (!found.some((entry) => entry.title === title)) {
        found.push({ title, pageNumber, isBonus, isChapter });
      }
      return null;
    }}
  />
);

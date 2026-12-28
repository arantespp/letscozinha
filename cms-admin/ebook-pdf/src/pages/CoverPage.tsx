import { Image, Page, View } from '@react-pdf/renderer';
import {
  LogoContainer,
  EbookTitle,
  EbookSubtitle,
  WrittenBy,
  type Props,
} from '../layout';
import { getCoverMosaic } from '../mosaics';
import { THEME } from '../theme';
import type { ReceitaComCores } from '../types';

/** Capa: o título sobre a foto escolhida ou um mosaico das receitas. */
export const CoverPage = (props: Props) => {
  const { ebook } = props;

  const mosaic = getCoverMosaic(ebook);

  const referenceRecipe = ebook.secoes.find(
    (section): section is ReceitaComCores =>
      section.tipo === 'receita' && !!section.cor_da_capa
  );

  const titleColor = referenceRecipe?.cores?.escura || THEME.colors.textDark;

  return (
    <Page
      size="A4"
      style={{
        backgroundColor: THEME.colors.neutral,
        padding: 0,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          width: '100%',
          height: '100%',
          display: 'flex',
          flexWrap: 'wrap',
        }}
      >
        {mosaic?.cells.map((photo, index) => {
          const size = { width: mosaic.width, height: mosaic.height };

          return photo ? (
            <Image
              key={index}
              src={photo}
              style={{ ...size, objectFit: 'cover' }}
            />
          ) : (
            <View key={index} style={size} />
          );
        })}
      </View>

      <View
        style={{
          backgroundColor: THEME.colors.neutral,
          width: '65%',
          height: '65%',
          borderRadius: THEME.radius,
          borderColor: THEME.colors.neutral,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-evenly',
          padding: THEME.spacing['2xl'],
          borderWidth: 1,
        }}
      >
        <LogoContainer />
        <View style={{ flexGrow: 1 }} />
        <View style={{ flexGrow: 1 }} />
        <EbookTitle {...props} color={titleColor} />
        <View style={{ flexGrow: 1 }} />
        <EbookSubtitle {...props} />
        <View style={{ flexGrow: 1 }} />
        <View style={{ flexGrow: 1 }} />
        <View style={{ flexGrow: 1 }} />
        <View
          style={{
            position: 'absolute',
            bottom: 0,
          }}
        >
          <WrittenBy {...props} />
        </View>
      </View>
    </Page>
  );
};

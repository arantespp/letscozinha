import { Text, View } from '@react-pdf/renderer';
import { InfoPage, type Props } from '../layout';
import { THEME } from '../theme';

/** Folha de rosto, com a edição e os direitos autorais. */
export const CopyrightPage = (props: Props) => {
  return (
    <InfoPage {...props}>
      <View
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: THEME.spacing.md,
          alignItems: 'center',
          maxWidth: '65%',
          alignSelf: 'center',
        }}
      >
        <Text
          style={{
            fontFamily: THEME.fonts.heading,
            fontSize: THEME.fontSize.md,
            fontWeight: 700,
            color: THEME.colors.textDark,
            textAlign: 'center',
            marginBottom: THEME.spacing.sm,
          }}
        >
          1ª Edição - {new Date().getFullYear()} - Lets Cozinha
        </Text>
        <Text
          style={{
            fontFamily: THEME.fonts.body,
            fontSize: THEME.fontSize.sm,
            lineHeight: 1.6,
            color: THEME.colors.textDark,
            textAlign: 'justify',
            maxWidth: '85%',
          }}
        >
          Nenhuma parte desta publicação pode ser reproduzida, armazenada em
          sistema de recuperação ou transmitida de qualquer forma ou por
          qualquer meio, eletrônico, mecânico, fotocópia, gravação ou outro, sem
          a permissão prévia por escrito do editor, exceto no caso de citações
          breves incorporadas em resenhas críticas e outros usos não comerciais
          permitidos pela lei de direitos autorais.
        </Text>
      </View>
    </InfoPage>
  );
};

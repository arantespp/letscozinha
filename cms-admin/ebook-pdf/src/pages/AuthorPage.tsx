import { Image, StyleSheet, View } from '@react-pdf/renderer';
import { Markdown } from '../Markdown';
import { BasePage, PageTitle, Signature, type Props } from '../layout';
import { THEME } from '../theme';

/** "Sobre Mim": texto e foto da autora; só aparece quando há texto. */
export const AuthorPage = (props: Props) => {
  const { sobre_mim, foto } = props.ebook.autora;
  if (!sobre_mim) return null;

  const styles = StyleSheet.create({
    container: {
      display: 'flex',
      flexDirection: 'row',
      height: '100%',
      width: '100%',
    },
    contentContainer: {
      flex: 1,
      padding: THEME.spacing['4xl'],
      paddingBottom: THEME.spacing['3xl'],
    },
    imageContainer: {
      width: '30vw',
      height: '100%',
    },
    authorImage: {
      width: '100%',
      height: '100%',
      objectFit: 'cover',
    },
  });

  return (
    <BasePage {...props}>
      <View style={styles.container} id="Sobre Mim">
        <View style={styles.contentContainer}>
          <PageTitle title="Sobre Mim" />
          <Markdown>{sobre_mim}</Markdown>
          <View style={{ marginTop: THEME.spacing.lg, alignSelf: 'flex-end' }}>
            <Signature {...props} />
          </View>
        </View>

        <View style={styles.imageContainer}>
          {foto && <Image src={foto} style={styles.authorImage} />}
        </View>
      </View>
    </BasePage>
  );
};

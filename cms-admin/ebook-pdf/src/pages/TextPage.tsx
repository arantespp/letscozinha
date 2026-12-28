import { StyleSheet, View } from '@react-pdf/renderer';
import { Markdown } from '../Markdown';
import {
  BasePage,
  PageTitle,
  Footer,
  SummaryEntry,
  type Props,
} from '../layout';
import { THEME } from '../theme';
import type { Summary, Texto } from '../types';

/** Texto livre, como uma apresentação. */
export const TextPage = (
  props: {
    section: Texto;
    found: Summary;
  } & Props
) => {
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      paddingHorizontal: THEME.spacing['4xl'],
      paddingTop: THEME.spacing['4xl'],
    },
  });

  return (
    <BasePage {...props}>
      <SummaryEntry
        found={props.found}
        title={props.section.titulo}
        isChapter
      />
      <View style={styles.container} id={props.section.titulo}>
        {props.section.titulo && <PageTitle title={props.section.titulo} />}
        <Markdown>{props.section.texto}</Markdown>
      </View>
      <Footer {...props} />
    </BasePage>
  );
};

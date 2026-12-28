import { Image, Text, View } from '@react-pdf/renderer';
import { Markdown, baseStyles } from '../Markdown';
import { BasePage, PageTitle, Footer, Signature, type Props } from '../layout';
import { getFinalPhotos } from '../mosaics';
import { THEME } from '../theme';

/** Mensagem de despedida e contato. */
export const FinalMessagePage = (props: Props) => {
  const firstImages = getFinalPhotos(props.ebook);

  return (
    <BasePage {...props}>
      <View style={{ flex: 1 }}>
        <View
          style={{
            flex: 1,
            width: '100vw',
            display: 'flex',
            flexDirection: 'row',
            marginBottom: THEME.spacing['2xl'],
          }}
        >
          {firstImages.map((url) => (
            <Image
              key={url}
              src={url}
              style={{ height: 'auto', objectFit: 'cover' }}
            />
          ))}
        </View>
        <View
          style={{
            paddingHorizontal: THEME.spacing['4xl'],
          }}
        >
          <PageTitle title="Mensagem Final" small />

          <Text
            style={{
              ...baseStyles.body,
              color: THEME.colors.textLight,
              marginBottom: THEME.spacing.lg,
            }}
          >
            Dúvidas, sugestões ou feedback? Entre em contato conosco:{' '}
            <Text style={{ fontStyle: 'italic' }}>
              contato@letscozinha.com.br
            </Text>
          </Text>

          <Markdown>
            {props.ebook.mensagem_final ||
              'Obrigado por ler nosso e-book! Esperamos que tenha gostado das receitas e dicas. Continue cozinhando com amor e criatividade!'}
          </Markdown>

          <View
            style={{
              alignSelf: 'flex-end',
              flexDirection: 'column',
              gap: THEME.spacing.sm,
              justifyContent: 'flex-start',
              alignItems: 'flex-end',
              marginTop: THEME.spacing['lg'],
            }}
          >
            <Text style={{ ...baseStyles.body, marginBottom: 0 }}>
              {props.ebook.despedida || 'Com carinho,'}
            </Text>
            <Signature {...props} />
          </View>
        </View>
        <Footer {...props} />
      </View>
    </BasePage>
  );
};

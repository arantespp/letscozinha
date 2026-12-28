import { Text, View } from '@react-pdf/renderer';
import { Markdown, baseStyles } from '../Markdown';
import { TeaCupIcon, SpoonIcon } from '../icons';
import { BasePage, PageTitle, Footer, type Props } from '../layout';
import { THEME } from '../theme';

/** "Para Começar": medidas usadas nas receitas. */
export const ImportantInfoPage = (props: Props) => {
  const measurements = [
    {
      name: '1 xícara de chá',
      icon: <TeaCupIcon size={THEME.fontSize['6xl']} />,
      measure: '240 ml',
    },
    {
      name: '1 colher de sopa',
      icon: <SpoonIcon size={THEME.fontSize['5xl']} />,
      measure: '15 ml',
    },
    {
      name: '1 colher de chá',
      icon: <SpoonIcon size={THEME.fontSize['3xl']} />,
      measure: '5 ml',
    },
  ];

  const markdownText = `
Sempre que possível, indico as quantidades em gramas, que devem prevalecer sobre as medidas em xícaras e colheres.
            
Todas as receitas deste e-book foram cuidadosamente testadas na minha cozinha. Cada uma delas foi preparada por mim, passo a passo, para garantir que funcionem de verdade.

As fotos também são autorais: cada imagem que você vê aqui foi registrada após o preparo real das receitas.
`;

  return (
    <BasePage {...props}>
      <View
        style={{
          paddingTop: THEME.spacing['4xl'],
          paddingHorizontal: THEME.spacing['4xl'],
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <PageTitle title="Para Começar" />
        <Markdown>
          Neste e-book, todas as receitas foram elaboradas com medidas
          padronizadas. Quando utilizo colheres e xícaras, refiro-me aos
          seguintes volumes:
        </Markdown>
        <View
          style={{
            display: 'flex',
            flexDirection: 'row',
            justifyContent: 'space-around',
            alignItems: 'stretch',
            marginTop: THEME.spacing['md'],
            marginBottom: THEME.spacing['xl'],
          }}
        >
          {measurements.map((item) => (
            <View
              key={item.name}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: THEME.spacing.xs,
              }}
            >
              <View
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: 64,
                }}
              >
                {item.icon}
              </View>
              <Text style={{ ...baseStyles.body, margin: 0 }}>{item.name}</Text>
              <Text
                style={{
                  ...baseStyles.body,
                  fontWeight: 'bold',
                  margin: 0,
                  fontSize: THEME.fontSize.lg,
                }}
              >
                {item.measure}
              </Text>
            </View>
          ))}
        </View>
        <Markdown>{markdownText}</Markdown>
        <View
          style={{
            flex: 1,
          }}
        ></View>
        <Footer {...props} />
      </View>
    </BasePage>
  );
};

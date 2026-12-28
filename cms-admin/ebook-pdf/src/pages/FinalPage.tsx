import { Link, StyleSheet, Text, View } from '@react-pdf/renderer';
import { InstagramIcon, GlobeIcon } from '../icons';
import { InfoPage, type Props } from '../layout';
import { THEME } from '../theme';

/** Última página: contatos e créditos. */
export const FinalPage = (props: Props) => {
  const styles = StyleSheet.create({
    container: {
      display: 'flex',
      flexDirection: 'column',
      gap: THEME.spacing.md,
    },
    section: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      paddingHorizontal: THEME.spacing['4xl'],
    },
    title: {
      fontFamily: THEME.fonts.heading,
      fontSize: THEME.fontSize['sm'],
      color: THEME.colors.textDark,
      marginBottom: THEME.spacing.xs,
      textAlign: 'center',
    },
    text: {
      fontFamily: THEME.fonts.body,
      fontSize: THEME.fontSize.md,
      color: THEME.colors.textLight,
      textAlign: 'center',
    },
  });

  const contact = [
    {
      name: 'Website',
      icon: <GlobeIcon />,
      label: 'www.letscozinha.com.br',
      href: 'https://www.letscozinha.com.br',
    },
    {
      name: 'Instagram',
      icon: <InstagramIcon />,
      label: '@letscozinha',
      href: 'https://www.instagram.com/letscozinha',
    },
  ];

  const staff = [
    {
      title: 'Produção e Edição',
      name: 'Letícia Ferreira',
    },
    {
      title: 'Design e Ilustração',
      name: 'Pedro Arantes',
    },
  ];

  return (
    <InfoPage {...props}>
      <View style={styles.container}>
        <View style={[styles.section, { marginBottom: THEME.spacing['lg'] }]}>
          {contact.map((item, index) => (
            <Link
              key={item.name}
              src={item.href}
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'baseline',
                gap: THEME.spacing.sm,
                textDecoration: 'none',
                marginTop: index > 0 ? THEME.spacing.sm : 0,
              }}
            >
              {item.icon}
              <Text style={styles.text}>{item.label}</Text>
            </Link>
          ))}
        </View>

        {staff.map((member) => (
          <View key={member.name} style={styles.section}>
            <Text style={styles.title}>{member.title}</Text>
            <Text style={styles.text}>{member.name}</Text>
          </View>
        ))}

        <View style={styles.section}>
          <Text
            style={{
              fontFamily: THEME.fonts.body,
              fontSize: THEME.fontSize.sm,
              color: THEME.colors.textLight,
              textAlign: 'center',
            }}
          >
            © {new Date().getFullYear()}{' '}
            <Text
              style={{
                fontFamily: THEME.fonts.heading,
                fontWeight: 700,
              }}
            >
              Lets Cozinha
            </Text>
            . Todos os direitos reservados.
          </Text>
        </View>
      </View>
    </InfoPage>
  );
};

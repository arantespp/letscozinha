import { Link, StyleSheet, Text, View } from '@react-pdf/renderer';
import React from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import { THEME } from './theme';

/** Estilos do texto corrido, também usados fora do Markdown. */
export const baseStyles = StyleSheet.create({
  h1: {
    fontFamily: THEME.fonts.heading,
    fontSize: THEME.fontSize['3xl'],
    fontWeight: 700,
    marginBottom: THEME.spacing.lg,
    color: THEME.colors.textDark,
  },
  h2: {
    fontFamily: THEME.fonts.heading,
    fontSize: THEME.fontSize['2xl'],
    fontWeight: 700,
    marginBottom: THEME.spacing.lg,
    color: THEME.colors.textDark,
  },
  h3: {
    fontFamily: THEME.fonts.heading,
    fontSize: THEME.fontSize['xl'],
    fontWeight: 700,
    marginBottom: THEME.spacing.md,
    color: THEME.colors.textDark,
  },
  h4: {
    fontFamily: THEME.fonts.heading,
    fontSize: THEME.fontSize['xl'],
    fontWeight: 700,
    marginBottom: THEME.spacing.md,
    color: THEME.colors.textDark,
  },
  h5: {
    fontFamily: THEME.fonts.heading,
    fontSize: THEME.fontSize['lg'],
    fontWeight: 700,
    marginBottom: THEME.spacing.md,
    color: THEME.colors.textDark,
  },
  h6: {
    fontFamily: THEME.fonts.heading,
    fontSize: THEME.fontSize['md'],
    fontWeight: 700,
    marginBottom: THEME.spacing.md,
    color: THEME.colors.textDark,
  },
  body: {
    fontFamily: THEME.fonts.body,
    fontSize: THEME.fontSize['md'],
    lineHeight: 1.6,
    marginBottom: THEME.spacing.md,
    color: THEME.colors.textDark,
    textAlign: 'justify',
  },
  strong: {
    fontWeight: 700,
  },
  em: {
    fontStyle: 'italic',
  },
  small: {
    fontFamily: THEME.fonts.body,
    fontSize: THEME.fontSize['sm'],
    marginBottom: THEME.spacing.md,
    color: THEME.colors.textLight,
  },
  list: {
    marginBottom: THEME.spacing.md,
    paddingLeft: THEME.spacing.sm,
  },
  li: {
    fontFamily: THEME.fonts.body,
    fontSize: THEME.fontSize['md'],
    lineHeight: 2,
    marginBottom: THEME.spacing.xs,
    color: THEME.colors.textDark,
  },
  blockquote: {
    borderLeft: `4px solid ${THEME.colors.primary}`,
    borderRadius: THEME.radius,
    paddingLeft: THEME.spacing.lg,
    marginBottom: THEME.spacing.md,
    paddingVertical: THEME.spacing.sm,
    gap: THEME.spacing.sm,
    color: THEME.colors.textLight,
  },
  link: {
    color: THEME.colors.primary,
    textDecoration: 'none',
    fontStyle: 'italic',
  },
});

type Node = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, never>;
  children?: Node[];
};

/** Marca, no texto de uma receita, um espaço que só existe no e-book. */
const SPACER = 'ebook-br';

/**
 * Deixa na raiz só o que o react-pdf aceita fora de `Text`: descarta quebras de
 * linha e põe texto solto em um parágrafo. `<ebook-br />` não se fecha em HTML,
 * então tudo o que vem depois chega como filho dele e volta para a raiz.
 */
const flattenRoot = () => (tree: Node) => {
  const flatten = (nodes: Node[] = []): Node[] =>
    nodes.flatMap((node) => {
      if (node.type === 'text') {
        if (!node.value?.trim()) return [];
        return [
          { type: 'element', tagName: 'p', properties: {}, children: [node] },
        ];
      }
      if (node.tagName !== SPACER) return [node];
      return [{ ...node, children: [] }, ...flatten(node.children)];
    });

  tree.children = flatten(tree.children);
};

type HeadingTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

const HEADINGS: HeadingTag[] = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];

const Item = (props: {
  marker: string;
  fontSize: number;
  children: React.ReactNode;
}) => (
  <Text style={{ ...baseStyles.li, fontSize: props.fontSize }}>
    {props.marker} {props.children}
  </Text>
);

/**
 * Markdown desenhado com os componentes do react-pdf, HTML inclusive. O que o
 * react-pdf não sabe desenhar, como uma tabela, sai só com o texto.
 */
export const Markdown = ({
  children: source,
  bodyFontSize = THEME.fontSize.md,
  headerColor = THEME.colors.textDark,
}: {
  children: string;
  headerColor?: string;
  bodyFontSize?: number;
}) => {
  const markdown = source.trim();
  const body = { ...baseStyles.body, fontSize: bodyFontSize };

  const list =
    (getMarker: (index: number) => string) =>
    ({ children }: { children?: React.ReactNode }) => (
      <View style={baseStyles.list}>
        {React.Children.toArray(children)
          .filter((child) => React.isValidElement(child))
          .map((child, index) => (
            <Item key={index} marker={getMarker(index)} fontSize={bodyFontSize}>
              {(child.props as { children?: React.ReactNode }).children}
            </Item>
          ))}
      </View>
    );

  const components: Components = {
    ...Object.fromEntries(
      HEADINGS.map((tag) => [
        tag,
        ({ children }: { children?: React.ReactNode }) => (
          <Text style={{ ...baseStyles[tag], color: headerColor }}>
            {children}
          </Text>
        ),
      ])
    ),
    p: ({ children }) => {
      const isLast =
        typeof children === 'string' && markdown.endsWith(children);

      return (
        <Text style={isLast ? { ...body, marginBottom: 0 } : body}>
          {children}
        </Text>
      );
    },
    strong: ({ children }) => <Text style={baseStyles.strong}>{children}</Text>,
    em: ({ children }) => <Text style={baseStyles.em}>{children}</Text>,
    small: ({ children }) => <Text style={baseStyles.small}>{children}</Text>,
    br: () => <Text>{'\n'}</Text>,
    ...{ [SPACER]: () => <View style={{ height: bodyFontSize }} /> },
    ul: list(() => '•'),
    ol: list((index) => `${index + 1}.`),
    blockquote: ({ children }) => (
      <View style={baseStyles.blockquote}>
        {React.Children.toArray(children)
          .filter((child) => React.isValidElement(child))
          .map((child, index) => (
            <Text key={index} style={{ ...baseStyles.body, marginBottom: 0 }}>
              {child}
            </Text>
          ))}
      </View>
    ),
    a: ({ children, href }) => (
      <Link src={href} style={baseStyles.link}>
        {children}
      </Link>
    ),
  };

  return (
    <ReactMarkdown
      rehypePlugins={[rehypeRaw, flattenRoot]}
      // `li` é desenhado pela lista, que sabe a posição de cada item
      allowedElements={[...Object.keys(components), 'li']}
      unwrapDisallowed
      components={components}
    >
      {markdown}
    </ReactMarkdown>
  );
};

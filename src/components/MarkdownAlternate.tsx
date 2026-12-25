import Head from 'next/head';

/**
 * Anuncia no `<head>` a versão em Markdown da página atual, servida em
 * `<path>.md`, para assistentes de IA que preferem texto a HTML.
 *
 * @param path - Caminho da página, sem barra no final (ex.: `/receitas/bolo`)
 */
export function MarkdownAlternate({ path }: { path: string }) {
  return (
    <Head>
      <link
        key="markdown"
        rel="alternate"
        type="text/markdown"
        href={`${path}.md`}
      />
    </Head>
  );
}

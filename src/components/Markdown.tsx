import { MDXClient, type MDXClientProps } from 'next-mdx-remote-client/csr';

const components: MDXClientProps['components'] = {
  // break-words evita overflow horizontal com palavras/URLs longas do CMS;
  // tabelas viram blocos roláveis em vez de alargar a página no mobile;
  // títulos ficam mais perto do texto que apresentam (Law of Proximity)
  wrapper: ({ children }) => (
    <section className="max-w-article break-words [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto [&_h2:not(:first-child)]:mt-lg [&_h3:not(:first-child)]:mt-md [&_ol]:list-decimal [&_ol]:pl-md [&_ol]:mb-sm [&_ol]:space-y-sm [&_ol>li]:pl-xs [&_ol>li]:marker:font-bold [&_li>p]:mb-0">
      {children}
    </section>
  ),
};

export function Markdown(props: MDXClientProps) {
  return (
    <MDXClient
      {...props}
      components={{ ...components, ...(props.components || {}) }}
    />
  );
}

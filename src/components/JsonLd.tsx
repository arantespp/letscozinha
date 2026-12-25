import type { Thing, WithContext } from 'schema-dts';

/**
 * Bloco JSON-LD de dados estruturados (schema.org). Escapa `<` para que um
 * texto do CMS não feche a tag `<script>`.
 *
 * @param schema - Schema sem `@context`; vazio não renderiza nada
 */
export function JsonLd<Schema extends Thing>({
  schema,
}: {
  schema?: Schema | null;
}) {
  const jsonLd: WithContext<Schema> | undefined = (() => {
    if (!schema) {
      return;
    }

    if (typeof schema === 'object') {
      return {
        '@context': 'https://schema.org',
        ...schema,
      };
    }
  })();

  if (!jsonLd) {
    return null;
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
      }}
    />
  );
}

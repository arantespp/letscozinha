import { getBreadcrumbSchema } from 'src/methods/getBreadcrumbSchema';
import { JsonLd } from './JsonLd';

/**
 * Item do breadcrumb para navegação hierárquica
 */
export interface BreadcrumbItem {
  /** Texto exibido no breadcrumb */
  name: string;
  /** URL do link; dispensável no último item, que é a página atual */
  href?: string;
}

/**
 * Trilha de navegação com o JSON-LD `BreadcrumbList` correspondente. O último
 * item é a página atual e não é um link.
 */
export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="py-2">
      <JsonLd schema={getBreadcrumbSchema(items)} />
      <ol className="flex flex-wrap items-center text-sm text-text-light">
        {items.map(({ name, href }, index) => {
          const isCurrent = index === items.length - 1;

          return (
            <li
              key={name}
              className={`flex items-center ${
                isCurrent
                  ? ''
                  : 'after:content-["/"] after:mx-2 after:text-text-muted'
              }`}
            >
              {isCurrent || !href ? (
                <span
                  aria-current={isCurrent ? 'page' : undefined}
                  className="text-text-strong font-medium"
                >
                  {name}
                </span>
              ) : (
                <a href={href} className="hover:text-text-strong">
                  {name}
                </a>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

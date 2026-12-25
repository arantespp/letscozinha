import Link from 'next/link';

export type PaginationProps = {
  /** Página atual, a partir de 1 */
  page: number;
  /** Total de páginas; com uma só, nada é exibido */
  pageCount: number;
  /** Caminho da lista (ex.: `/receitas`); a primeira página não leva `?page` */
  basePath: string;
};

const itemClass = 'inline-flex items-center min-h-[44px] px-sm font-medium';

/**
 * Navegação entre as páginas de uma lista. Usa links, e não botões, porque
 * buscadores só seguem `<a href>`.
 */
export function Pagination({ page, pageCount, basePath }: PaginationProps) {
  if (pageCount <= 1) return null;

  const renderLink = (target: number, label: string, rel: 'prev' | 'next') =>
    target < 1 || target > pageCount ? (
      <span className={`${itemClass} opacity-50`} aria-disabled="true">
        {label}
      </span>
    ) : (
      <Link
        href={target === 1 ? basePath : `${basePath}?page=${target}`}
        rel={rel}
        className={itemClass}
      >
        {label}
      </Link>
    );

  return (
    <nav
      aria-label="Paginação"
      className="flex flex-wrap items-center justify-center gap-sm"
    >
      {renderLink(page - 1, 'Anterior', 'prev')}
      <span className="text-text-light" aria-current="page">
        Página {page} de {pageCount}
      </span>
      {renderLink(page + 1, 'Próxima', 'next')}
    </nav>
  );
}

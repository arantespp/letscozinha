import Link from 'next/link';

interface RecipeBylineProps {
  /** Nome da autora; vazio esconde a autoria */
  author: string;
  /** Data de publicação (ISO 8601) */
  publishedAt: string;
  /** Data da última atualização (ISO 8601) */
  updatedAt: string;
}

// Fuso fixo: servidor e navegador precisam gerar o mesmo texto
const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'long',
  timeZone: 'America/Sao_Paulo',
});

/** Autoria e datas da receita, os mesmos dados do JSON-LD. */
export function RecipeByline({
  author,
  publishedAt,
  updatedAt,
}: RecipeBylineProps) {
  const published = dateFormat.format(new Date(publishedAt));
  const updated = dateFormat.format(new Date(updatedAt));

  return (
    <div className="text-sm text-text-light">
      <p className="mb-0">
        {author && (
          <>
            Por{' '}
            <Link href="/conheca-a-lets" rel="author">
              {author}
            </Link>
            {' · '}
          </>
        )}
        Publicada em <time dateTime={publishedAt}>{published}</time>
        {updated !== published && (
          <>
            {' · Atualizada em '}
            <time dateTime={updatedAt}>{updated}</time>
          </>
        )}
      </p>
    </div>
  );
}

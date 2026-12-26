import Link from 'next/link';
import { getTimeLabels, type RecipeTimes } from 'src/methods/recipeTimes';

interface RecipeBylineProps {
  /** Nome da autora; vazio esconde a autoria */
  author: string;
  /** Data de publicação (ISO 8601) */
  publishedAt: string;
  /** Data da última atualização (ISO 8601) */
  updatedAt: string;
  /** Quantidade de ingredientes; zero esconde o item */
  ingredientsCount: number;
  /** Quantidade de passos do modo de preparo; zero esconde o item */
  stepsCount: number;
  /** Rendimento da receita (ex.: "12 muffins") */
  recipeYield?: string;
  /** Tempos de preparo e de cozimento; os que faltam não aparecem */
  times?: RecipeTimes;
}

// Fuso fixo: servidor e navegador precisam gerar o mesmo texto
const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'long',
  timeZone: 'America/Sao_Paulo',
});

const count = (value: number, singular: string, plural: string) =>
  value > 0 ? `${value} ${value === 1 ? singular : plural}` : null;

/**
 * Autoria, datas e resumo da receita (tempos, ingredientes, passos e rendimento),
 * logo abaixo do título. Mostra na página os mesmos dados do JSON-LD.
 */
export function RecipeByline({
  author,
  publishedAt,
  updatedAt,
  ingredientsCount,
  stepsCount,
  recipeYield,
  times = {},
}: RecipeBylineProps) {
  const published = dateFormat.format(new Date(publishedAt));
  const updated = dateFormat.format(new Date(updatedAt));

  const facts = [
    ...getTimeLabels(times),
    count(ingredientsCount, 'ingrediente', 'ingredientes'),
    count(stepsCount, 'passo', 'passos'),
    recipeYield && `Rendimento: ${recipeYield}`,
  ].filter(Boolean);

  return (
    <div className="text-sm text-text-light">
      {facts.length > 0 && (
        <p className="mb-xs font-medium text-text-dark">{facts.join(' · ')}</p>
      )}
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

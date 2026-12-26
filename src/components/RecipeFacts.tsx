import { getTimeLabels, type RecipeTimes } from 'src/methods/recipeTimes';

export type RecipeSummary = {
  /** Quantidade de ingredientes; zero esconde o item */
  ingredientsCount: number;
  /** Quantidade de passos do modo de preparo; zero esconde o item */
  stepsCount: number;
  /** Rendimento da receita (ex.: "12 muffins") */
  recipeYield?: string;
  /** Tempos de preparo e de cozimento; os que faltam não aparecem */
  times: RecipeTimes;
};

const count = (value: number, singular: string, plural: string) =>
  value > 0 ? `${value} ${value === 1 ? singular : plural}` : null;

/**
 * Resumo da receita em etiquetas: tempos, rendimento, ingredientes e passos.
 * Mostra na página os mesmos dados do JSON-LD.
 */
export function RecipeFacts({
  ingredientsCount,
  stepsCount,
  recipeYield,
  times,
}: RecipeSummary) {
  const facts = [
    ...getTimeLabels(times),
    recipeYield && `Rendimento: ${recipeYield}`,
    count(ingredientsCount, 'ingrediente', 'ingredientes'),
    count(stepsCount, 'passo', 'passos'),
  ].filter(Boolean);

  if (facts.length === 0) return null;

  return (
    <ul className="mb-0 flex list-none flex-wrap gap-2 text-sm font-medium">
      {facts.map((fact) => (
        <li key={fact} className="rounded-full bg-muted px-3 py-1">
          {fact}
        </li>
      ))}
    </ul>
  );
}

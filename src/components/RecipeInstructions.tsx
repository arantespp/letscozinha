import { IngredientsChecklist } from './IngredientsChecklist';
import { KeepScreenOn } from './KeepScreenOn';
import { Markdown } from './Markdown';

/**
 * Ingredientes e modo de preparo. No desktop, lado a lado: a coluna mais curta
 * fica fixa enquanto a outra rola. Sem ingredientes, é uma coluna só.
 */
export function RecipeInstructions({
  ingredientsSource,
  stepsSource,
}: {
  /** MDX compilado da seção de ingredientes; vazio quando não existe */
  ingredientsSource: string;
  /** MDX compilado do restante da receita */
  stepsSource: string;
}) {
  return (
    <div
      className={
        ingredientsSource
          ? 'grid items-start gap-md md:grid-cols-[2fr_3fr] md:gap-xl'
          : ''
      }
    >
      {ingredientsSource && (
        <div className="min-w-0 md:sticky md:top-28">
          <IngredientsChecklist compiledSource={ingredientsSource} />
        </div>
      )}
      <div className="min-w-0 text-lg md:sticky md:top-28">
        <div className="mb-2">
          <KeepScreenOn />
        </div>
        <Markdown compiledSource={stepsSource} />
      </div>
    </div>
  );
}

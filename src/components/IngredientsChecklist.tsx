import * as React from 'react';
import { Markdown } from './Markdown';

const isNestedList = (child: React.ReactNode) =>
  React.isValidElement(child) && (child.type === 'ul' || child.type === 'ol');

/** Item com caixa de seleção; uma lista aninhada fica fora do `<label>`. */
function IngredientItem({ children }: { children?: React.ReactNode }) {
  const nodes = React.Children.toArray(children);

  return (
    <li>
      <label className="flex min-h-[44px] md:min-h-9 items-center gap-3 py-1 cursor-pointer">
        <input
          type="checkbox"
          className="peer size-5 shrink-0 cursor-pointer accent-primary"
        />
        <span className="leading-snug peer-checked:line-through peer-checked:text-text-light">
          {nodes.filter((node) => !isNestedList(node))}
        </span>
      </label>
      {nodes.filter(isNestedList)}
    </li>
  );
}

/**
 * Seção "Ingredientes" da receita, com itens que a pessoa marca enquanto
 * separa ou usa. As marcas valem só para a visita.
 */
export function IngredientsChecklist({
  compiledSource,
}: {
  /** MDX compilado só com a seção de ingredientes */
  compiledSource: string;
}) {
  return (
    <div className="rounded-lg bg-primary/10 p-sm md:p-md [&_ul]:list-none [&_ul]:mb-0 [&_ul_ul]:pl-md">
      <Markdown
        compiledSource={compiledSource}
        components={{ li: IngredientItem }}
      />
    </div>
  );
}

import * as React from 'react';

/**
 * Texto que no mobile mostra duas linhas e abre com um toque, para o conteúdo
 * seguinte ficar na primeira tela. No desktop aparece inteiro.
 */
export function ExpandableText({
  children,
}: {
  /** Texto completo; está sempre no HTML */
  children: string;
}) {
  const [isExpanded, setIsExpanded] = React.useState(false);
  const id = React.useId();

  return (
    <div>
      <p
        id={id}
        className={`mb-0 text-text-light leading-relaxed ${isExpanded ? '' : 'line-clamp-2 md:line-clamp-none'}`}
      >
        {children}
      </p>
      <button
        type="button"
        onClick={() => setIsExpanded((value) => !value)}
        aria-expanded={isExpanded}
        aria-controls={id}
        className="md:hidden min-h-[44px] text-sm font-medium underline text-text-dark cursor-pointer"
      >
        {isExpanded ? 'Mostrar menos' : 'Ler mais'}
      </button>
    </div>
  );
}

import { getMarkdownAst } from './getMarkdownAst';

type MarkdownNode = {
  type: string;
  depth?: number;
  value?: string;
  children?: MarkdownNode[];
};

/** Bloco do modo de preparo; `name` é o subtítulo (ex.: "Massa"), se houver. */
export type RecipeStepsSection = { name?: string; steps: string[] };

export type ParsedRecipe = {
  ingredients: string[];
  sections: RecipeStepsSection[];
  /** Rendimento escrito na receita (ex.: "12 muffins") */
  recipeYield?: string;
};

const toText = (node: MarkdownNode): string => {
  if (node.type === 'break') return '\n';
  return node.value ?? (node.children ?? []).map(toText).join('');
};

const toLines = (node: MarkdownNode) =>
  toText(node)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

/** Textos dos itens de uma lista, com os itens aninhados em seguida. */
const getListItems = (list: MarkdownNode): string[] =>
  (list.children ?? []).flatMap((item) => {
    const children = item.children ?? [];
    const text = children
      .filter((child) => child.type !== 'list')
      .flatMap(toLines)
      .join(' ');

    return [
      ...(text ? [text] : []),
      ...children
        .filter((child) => child.type === 'list')
        .flatMap(getListItems),
    ];
  });

const isHeading = (node: MarkdownNode, title: string) =>
  node.type === 'heading' &&
  node.depth === 2 &&
  toText(node).trim().toLowerCase() === title;

/** Nós entre o título de nível 2 e o próximo; null quando ele não existe. */
const getBlock = (nodes: MarkdownNode[], title: string) => {
  const start = nodes.findIndex((node) => isHeading(node, title));
  if (start === -1) return null;

  const rest = nodes.slice(start + 1);
  const end = rest.findIndex(
    (node) => node.type === 'heading' && node.depth === 2
  );

  return end === -1 ? rest : rest.slice(0, end);
};

/** Parágrafo todo em itálico é observação, não um passo. */
const isNote = (node: MarkdownNode) =>
  !!node.children?.length &&
  node.children.every((child) => child.type === 'emphasis');

const YIELD_PATTERN = /^rendimento(?: aproximado)?:\s*(.+?)\.?$/i;

/**
 * Lê ingredientes, passos e rendimento do Markdown da receita. Sem o título
 * "Modo de preparo", os parágrafos fora de "Ingredientes" são os passos.
 */
export const parseRecipe = async (receita: string): Promise<ParsedRecipe> => {
  const ast: MarkdownNode = await getMarkdownAst(receita ?? '');
  const nodes = ast.children ?? [];

  const ingredientsBlock = getBlock(nodes, 'ingredientes') ?? [];
  const stepsBlock =
    getBlock(nodes, 'modo de preparo') ??
    nodes.filter((node) => !ingredientsBlock.includes(node));

  const recipeYield = nodes
    .filter((node) => node.type === 'paragraph')
    .flatMap(toLines)
    .map((line) => YIELD_PATTERN.exec(line)?.[1])
    .find(Boolean);

  const sections: RecipeStepsSection[] = [];

  for (const node of stepsBlock) {
    if (node.type === 'heading') {
      if (node.depth === 3) {
        sections.push({ name: toText(node).trim(), steps: [] });
      }
      continue;
    }

    const steps =
      node.type === 'list'
        ? getListItems(node)
        : node.type === 'paragraph' && !isNote(node)
          ? toLines(node).filter((line) => !YIELD_PATTERN.test(line))
          : [];

    if (steps.length === 0) continue;
    if (sections.length === 0) sections.push({ steps: [] });
    sections[sections.length - 1].steps.push(...steps);
  }

  return {
    ingredients: ingredientsBlock
      .filter((node) => node.type === 'list')
      .flatMap(getListItems),
    sections: sections.filter(({ steps }) => steps.length > 0),
    ...(recipeYield ? { recipeYield } : {}),
  };
};

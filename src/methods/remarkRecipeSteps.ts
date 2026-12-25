import {
  getStepsBlock,
  isNote,
  isStepLine,
  toText,
  type MarkdownNode,
} from './parseRecipe';

/** Quebra um parágrafo em uma lista de nós por linha, mantendo links e ênfases. */
const splitLines = (paragraph: MarkdownNode): MarkdownNode[][] => {
  const lines: MarkdownNode[][] = [[]];

  for (const child of paragraph.children ?? []) {
    if (child.type === 'break') {
      lines.push([]);
      continue;
    }

    if (child.type !== 'text') {
      lines[lines.length - 1].push(child);
      continue;
    }

    (child.value ?? '').split('\n').forEach((value, index) => {
      if (index > 0) lines.push([]);
      if (value) lines[lines.length - 1].push({ type: 'text', value });
    });
  }

  return lines.filter((line) => line.map(toText).join('').trim() !== '');
};

const toParagraph = (children: MarkdownNode[]): MarkdownNode => ({
  type: 'paragraph',
  children,
});

/** Troca os parágrafos de um trecho (entre subtítulos) por listas numeradas. */
const numberSection = (nodes: MarkdownNode[]): MarkdownNode[] => {
  const isPlainText = nodes.every(
    (node) =>
      node.type === 'paragraph' &&
      !node.children?.some((child) => child.type === 'image')
  );
  if (!isPlainText) return nodes;

  const lines = nodes.flatMap((node) =>
    isNote(node)
      ? [{ content: node, isStep: false }]
      : splitLines(node).map((line) => ({
          content: toParagraph(line),
          isStep: isStepLine(line.map(toText).join('').trim()),
        }))
  );
  if (lines.filter(({ isStep }) => isStep).length < 2) return nodes;

  const result: MarkdownNode[] = [];
  let count = 0;

  for (const { content, isStep } of lines) {
    if (!isStep) {
      result.push(content);
      continue;
    }

    count += 1;
    const item: MarkdownNode = {
      type: 'listItem',
      spread: false,
      children: [content],
    };
    const last = result[result.length - 1];

    if (last?.type === 'list') {
      last.children?.push(item);
    } else {
      // Depois de uma observação, a numeração continua de onde parou
      result.push({
        type: 'list',
        ordered: true,
        start: count,
        spread: false,
        children: [item],
      });
    }
  }

  return result;
};

/**
 * Plugin do remark que numera os passos do "Modo de preparo". No CMS, cada
 * passo é um parágrafo ou só uma linha, e o Markdown junta linhas seguidas em
 * um único parágrafo.
 */
export const remarkRecipeSteps = () => (tree: MarkdownNode) => {
  const nodes = tree.children ?? [];
  const block = getStepsBlock(nodes);
  if (!block?.length) return;

  const numbered: MarkdownNode[] = [];
  let section: MarkdownNode[] = [];

  for (const node of block) {
    if (node.type === 'heading') {
      numbered.push(...numberSection(section), node);
      section = [];
    } else {
      section.push(node);
    }
  }
  numbered.push(...numberSection(section));

  nodes.splice(nodes.indexOf(block[0]), block.length, ...numbered);
};

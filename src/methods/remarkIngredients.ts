import { getIngredientsNodes, type MarkdownNode } from './parseRecipe';

/** Sem `spread`, o item da lista não ganha um `<p>`, inválido em um `<label>`. */
const tighten = (node: MarkdownNode) => {
  if (node.type === 'list' || node.type === 'listItem') node.spread = false;
  node.children?.forEach(tighten);
};

/**
 * Plugin do remark que separa a seção "Ingredientes" do resto da receita, para
 * a página exibir as duas lado a lado: `only` deixa só ela, `without` a remove.
 */
export const remarkIngredients =
  ({ keep }: { keep: 'only' | 'without' }) =>
  (tree: MarkdownNode) => {
    const nodes = tree.children ?? [];
    const ingredients = getIngredientsNodes(nodes);

    if (keep === 'without') {
      tree.children = nodes.filter((node) => !ingredients.includes(node));
      return;
    }

    ingredients.forEach(tighten);
    tree.children = ingredients;
  };

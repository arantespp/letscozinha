import type { MarkdownNode } from 'src/methods/parseRecipe';
import { toText } from 'src/methods/parseRecipe';
import { getMarkdownAst } from 'src/methods/getMarkdownAst';
import { remarkIngredients } from 'src/methods/remarkIngredients';

const RECIPE = `Uma observação.

## Ingredientes

### Massa

- 2 ovos

- 1 xícara de farinha

## Modo de preparo

Misture tudo.`;

const run = async (source: string, keep: 'only' | 'without') => {
  const tree = (await getMarkdownAst(source)) as MarkdownNode;
  remarkIngredients({ keep })(tree);
  return tree.children ?? [];
};

test('only deixa a seção de ingredientes, com o título e os subtítulos', async () => {
  const nodes = await run(RECIPE, 'only');

  expect(nodes.map(({ type }) => type)).toEqual(['heading', 'heading', 'list']);
  expect(toText(nodes[2])).toBe('2 ovos1 xícara de farinha');
});

test('only junta os itens espaçados, que virariam parágrafos', async () => {
  const list = (await run(RECIPE, 'only'))[2];

  expect(list.spread).toBe(false);
  expect(list.children?.every(({ spread }) => spread === false)).toBe(true);
});

test('without mantém todo o resto da receita', async () => {
  const nodes = await run(RECIPE, 'without');

  expect(nodes.map(toText)).toEqual([
    'Uma observação.',
    'Modo de preparo',
    'Misture tudo.',
  ]);
});

test('receita sem ingredientes não muda com without', async () => {
  const source = '## Modo de preparo\n\nMisture.';

  expect(await run(source, 'only')).toEqual([]);
  expect((await run(source, 'without')).map(toText)).toEqual([
    'Modo de preparo',
    'Misture.',
  ]);
});

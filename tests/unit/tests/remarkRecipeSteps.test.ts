import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { toText, type MarkdownNode } from 'src/methods/parseRecipe';
import { remarkRecipeSteps } from 'src/methods/remarkRecipeSteps';

const run = (markdown: string) => {
  const processor = unified().use(remarkParse);
  const tree = processor.parse(markdown) as unknown as MarkdownNode;
  remarkRecipeSteps()(tree);

  return (tree.children ?? []).map((node) =>
    node.type === 'list'
      ? {
          ordered: node.ordered,
          start: node.start,
          items: node.children?.map(toText),
        }
      : `${node.type}: ${toText(node)}`
  );
};

test('numera linhas coladas e parágrafos, por subtítulo', () => {
  expect(
    run(
      [
        '## Ingredientes',
        'A gosto.\nSem lista.',
        '## Modo de preparo',
        'Bata.\nAsse a [massa](/receitas/massa).',
        'Espere.',
        '### Cobertura',
        'Misture.',
        '## Curiosidade',
        'Um.\nDois.',
      ].join('\n\n')
    )
  ).toEqual([
    'heading: Ingredientes',
    'paragraph: A gosto.\nSem lista.',
    'heading: Modo de preparo',
    { ordered: true, start: 1, items: ['Bata.', 'Asse a massa.', 'Espere.'] },
    'heading: Cobertura',
    'paragraph: Misture.',
    'heading: Curiosidade',
    'paragraph: Um.\nDois.',
  ]);
});

test('observação, dica e rendimento não são numerados', () => {
  expect(
    run(
      '## Modo de Preparo\n\nBata.\n\n_Use a batedeira._\n\nAsse.\n\nDica 1: sirva frio.\n\nSugestões de recheio: creme.\n\n_Rendimento: 8 fatias._'
    )
  ).toEqual([
    'heading: Modo de Preparo',
    { ordered: true, start: 1, items: ['Bata.'] },
    'paragraph: Use a batedeira.',
    { ordered: true, start: 2, items: ['Asse.'] },
    'paragraph: Dica 1: sirva frio.',
    'paragraph: Sugestões de recheio: creme.',
    'paragraph: Rendimento: 8 fatias.',
  ]);
});

test('listas e receitas sem o título ficam como estão', () => {
  expect(run('## Modo de preparo\n\n1. Bata.\n2. Asse.')[1]).toEqual({
    ordered: true,
    start: 1,
    items: ['Bata.', 'Asse.'],
  });
  expect(run('Bata.\nAsse.')).toEqual(['paragraph: Bata.\nAsse.']);
});

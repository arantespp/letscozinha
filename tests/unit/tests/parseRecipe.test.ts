import { parseRecipe } from 'src/methods/parseRecipe';

test('lê ingredientes, passos e rendimento', async () => {
  const receita = [
    '## Ingredientes',
    '- 2 **ovos**\n- 1 [massa](/receitas/massa) pronta',
    '### Opcionais',
    '- Nozes\n  - picadas',
    '## Modo de Preparo',
    'Misture a [massa](/receitas/massa) com os ovos.\nAsse.',
    '### Montagem',
    '1. Corte\n2. Sirva',
    '_Renderam bem._',
    '_Rendimento aproximado: 12 muffins._',
  ].join('\n\n');

  expect(await parseRecipe(receita)).toEqual({
    ingredients: ['2 ovos', '1 massa pronta', 'Nozes', 'picadas'],
    sections: [
      { steps: ['Misture a massa com os ovos.', 'Asse.'] },
      { name: 'Montagem', steps: ['Corte', 'Sirva'] },
    ],
    recipeYield: '12 muffins',
  });
});

test('ingredientes como última seção não ficam vazios', async () => {
  expect(await parseRecipe('## Ingredientes\n\n- 1 ovo')).toEqual({
    ingredients: ['1 ovo'],
    sections: [],
  });
});

test('sem títulos, os parágrafos são os passos', async () => {
  expect(await parseRecipe('Pique.\n\nCozinhe.')).toEqual({
    ingredients: [],
    sections: [{ steps: ['Pique.', 'Cozinhe.'] }],
  });
});

test('receita vazia não tem passos', async () => {
  expect(await parseRecipe('')).toEqual({ ingredients: [], sections: [] });
});

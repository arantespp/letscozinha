import {
  dropDissimilar,
  matchesIntents,
  meetsRestrictions,
  parseSearch,
} from '../../../src/cms/recipeSearch';

const recipe = (args: {
  title?: string;
  resumo?: string;
  categorias?: string[];
  content?: string;
}) => ({ title: 'Receita', resumo: '', categorias: [], content: '', ...args });

const allows = (search: string, args: Parameters<typeof recipe>[0]) =>
  meetsRestrictions({
    restrictions: parseSearch(search).restrictions,
    recipe: recipe(args),
  });

describe('parseSearch', () => {
  test.each([
    ['bolo de chocolate', 'bolo de chocolate', [], []],
    ['jantar leve sem carne', '', ['refeicao', 'leve'], ['carne']],
    ['comida para dias frios', '', ['frio'], []],
    ['receitas para o inverno', '', ['frio'], []],
    ['lasanha sem carne', 'lasanha', ['refeicao'], ['carne']],
    ['bolo sem ovo e leite', 'bolo', [], ['ovo', 'leite']],
    ['bolo sem adição de açúcar', 'bolo', [], ['acucar']],
    ['pão sem glúten e sem lactose', 'pao', [], ['gluten', 'lactose']],
    ['torta sem forno', 'torta', [], ['forno']],
    ['almoço vegetariano', '', ['refeicao'], ['carne']],
    ['sem carne', '', ['refeicao'], ['carne']],
    ['jantar com frango', 'frango', ['refeicao'], []],
    ['bolo sem ovo e rápido', 'bolo rapido', [], ['ovo']],
    ['bolo vegano', 'bolo', [], ['vegano']],
    ['quiche fria', 'quiche fria', [], []],
    ['bolo sem', 'bolo sem', [], []],
  ])('%s', (search, text, intents, restrictions) => {
    const parsed = parseSearch(search);
    expect(parsed.text).toBe(text);
    expect(parsed.intents.map(({ id }) => id)).toEqual(intents);
    expect(parsed.restrictions.map(({ term }) => term)).toEqual(restrictions);
  });
});

describe('meetsRestrictions', () => {
  test.each([
    ['Refogue a carne moída.', false],
    ['Junte o frango desfiado.', false],
    ['Doure as linguiças.', false],
    ['Recheio sem carne, com ricota.', true],
    ['Refogue a berinjela.', true],
  ])('sem carne: %s', (content, expected) => {
    expect(allows('sem carne', { content })).toBe(expected);
  });

  test('sem carne olha também o nome e as categorias', () => {
    expect(allows('sem carne', { title: 'Risoto de carne seca' })).toBe(false);
    expect(allows('sem carne', { categorias: ['carnes-frango-peixe'] })).toBe(
      false
    );
  });

  test('alergia ou intolerância exige que a receita declare', () => {
    expect(allows('sem glúten', { content: 'Bata a banana.' })).toBe(false);
    expect(allows('sem glúten', { resumo: 'Pão sem glúten' })).toBe(true);
    expect(allows('sem glúten', { categorias: ['sem-gluten'] })).toBe(true);
    expect(allows('sem ovo', { content: 'Use maionese.' })).toBe(false);
    expect(
      allows('sem açúcar', { title: 'Muffin (sem adição de açúcar)' })
    ).toBe(true);
  });

  test('negar um ingrediente não nega o seguinte', () => {
    expect(allows('sem ovo', { resumo: 'bolo sem leite, com ovo' })).toBe(
      false
    );
    expect(allows('sem ovo', { resumo: 'bolo sem leite, ovo mexido' })).toBe(
      false
    );
    expect(allows('sem ovo', { resumo: 'bolo sem leite e ovo' })).toBe(true);
  });

  test('declarar sem glúten não vale para receita com trigo', () => {
    expect(
      allows('sem glúten', {
        resumo: 'sem glúten',
        content: 'Farinha de trigo',
      })
    ).toBe(false);
  });

  test('sem glúten no nome vale mesmo que o texto cite trigo', () => {
    expect(
      allows('sem glúten', {
        title: 'Torta sem glúten',
        content: 'Absorve mais que a farinha de trigo.',
      })
    ).toBe(true);
  });

  test('vegano exige que a receita declare', () => {
    expect(allows('vegano', { resumo: 'opção vegana' })).toBe(true);
    expect(allows('vegano', { categorias: ['vegetarianas-veganas'] })).toBe(
      false
    );
  });

  test('todas as restrições valem', () => {
    const search = 'sem glúten e sem lactose';
    expect(allows(search, { resumo: 'sem glúten' })).toBe(false);
    expect(allows(search, { resumo: 'sem glúten e sem lactose' })).toBe(true);
  });
});

test('matchesIntents exige uma categoria de cada intenção', () => {
  const { intents } = parseSearch('jantar leve');
  expect(
    matchesIntents({
      intents,
      categorias: ['receitas-saudaveis', 'receitas-salgadas'],
    })
  ).toBe(true);
  expect(matchesIntents({ intents, categorias: ['receitas-salgadas'] })).toBe(
    false
  );
});

test('dropDissimilar corta o que fica longe do melhor resultado', () => {
  const results = (scores: number[]) =>
    scores.map((similarity_score) => ({ similarity_score }));

  expect(dropDissimilar(results([0.7, 0.5, 0.3]))).toEqual(results([0.7, 0.5]));
  expect(dropDissimilar(results([0.18, 0.16]))).toEqual([]);
  expect(dropDissimilar([])).toEqual([]);
});

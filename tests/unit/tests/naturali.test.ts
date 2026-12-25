import { getPathsToRevalidate, rankTextMatch } from '../../../src/cms/naturali';

describe('rankTextMatch', () => {
  const recipe = {
    nome: 'Pão de abobrinha',
    outros: 'lanche, receita com brigadeiro',
  };

  test.each([
    ['paes', null],
    ['pao', 0],
    ['abobri', 0],
    ['PÃO abob', 0],
    ['brig', 1],
    ['pao brig', 1],
    ['frango', null],
    ['  ', null],
  ])('%s -> %s', (search, expected) => {
    expect(rankTextMatch({ search, ...recipe })).toBe(expected);
  });
});

describe('getPathsToRevalidate', () => {
  test('receita revalida a página dela e as que a listam', () => {
    expect(
      getPathsToRevalidate({
        path: '/receitas/bolo.md',
        metadata: { categorias: ['doces'] },
      })
    ).toEqual([
      '/',
      '/categorias',
      '/receitas/todas-as-receitas',
      '/receitas/bolo',
      '/categorias/doces',
    ]);
  });

  test('caminho desconhecido não revalida nada', () => {
    expect(getPathsToRevalidate({ path: '/outros/x.md' })).toEqual([]);
    expect(getPathsToRevalidate({ path: null })).toEqual([]);
  });
});

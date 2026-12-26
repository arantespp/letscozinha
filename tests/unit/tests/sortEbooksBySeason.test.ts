import { sortEbooksBySeason } from 'src/methods/sortEbooksBySeason';

const ebooks = [
  'sobremesas-de-natal',
  'bolachinhas-caseiras',
  'receitas-de-inverno',
  'receitas-de-festa-junina',
].map((slug) => ({ slug }));

const sort = (date: string) =>
  sortEbooksBySeason(ebooks, new Date(date)).map(({ slug }) => slug);

test('o e-book da época vem primeiro', () => {
  expect(sort('2026-12-01T12:00:00Z')[0]).toBe('sobremesas-de-natal');
  expect(sort('2026-06-10T12:00:00Z').slice(0, 2)).toEqual([
    'receitas-de-inverno',
    'receitas-de-festa-junina',
  ]);
});

test('fora da época, vem depois dos que valem o ano todo', () => {
  expect(sort('2026-12-27T12:00:00Z')[0]).toBe('bolachinhas-caseiras');
});

test('o dia vira no fuso de São Paulo', () => {
  expect(sort('2026-12-26T02:59:00Z')[0]).toBe('sobremesas-de-natal');
  expect(sort('2026-12-26T03:00:00Z')[0]).toBe('bolachinhas-caseiras');
});

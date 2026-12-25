import type { Recipe } from 'src/cms/recipes';
import {
  getCategoryMarkdown,
  getEbookMarkdown,
  getEbooksMarkdown,
  getRecipeMarkdown,
} from 'src/methods/markdownDocuments';
import {
  pickPublicEbook,
  pickPublicRecipe,
  pickRecipeForCard,
} from 'src/methods/publicContent';
import { ebook } from '../fixtures/ebook';

const recipe: Recipe = {
  id: 1,
  documentId: 'cookie',
  slug: 'cookie-de-cacau',
  nome: 'Cookie de cacau',
  descricao: 'Cookie macio.',
  meta_descricao: 'Aprenda a fazer cookie.',
  keywords: 'cookie',
  receita:
    '## Ingredientes\n\n- segredo de cacau\n\n## Modo de preparo\n\nMisture.\n\nAsse.\n\nToque final da Lets.',
  createdAt: '2024-07-12T15:00:00.000Z',
  updatedAt: '2025-10-05T15:00:00.000Z',
};

const exclusive: Recipe = { ...recipe, mostrar_ebook: ebook };

const SECRETS = /segredo|Toque final/;

test('as props públicas não levam o PDF nem a receita exclusiva', () => {
  const props = [
    pickPublicEbook(ebook),
    pickPublicRecipe(exclusive),
    pickRecipeForCard(exclusive),
  ];

  expect(JSON.stringify(props)).not.toMatch(SECRETS);
  expect(pickPublicRecipe(recipe).receita).toBe(recipe.receita);
});

test('pickRecipeForCard mantém só a primeira imagem', () => {
  const image = { ...ebook.imagem, formats: { small: ebook.imagem } };
  const card = pickRecipeForCard({ ...recipe, imagens: [image, image] });

  expect(card.imagens).toHaveLength(1);
  expect(card.imagens?.[0].formats?.small?.url).toBe(image.url);
});

test('o card é serializável com uma imagem só de url e dimensões', () => {
  const card = pickRecipeForCard({
    ...recipe,
    imagens: [{ url: 'https://cdn/a.jpg', width: 1, height: 1 }],
  });

  expect(card).toStrictEqual(JSON.parse(JSON.stringify(card)));
});

test('Markdown da receita exclusiva mostra o preview e o e-book', async () => {
  const markdown = await getRecipeMarkdown({ recipe: exclusive });

  expect(markdown).not.toMatch(SECRETS);
  expect(markdown).toContain('Misture.\n\nAsse.');
  expect(markdown).toContain(
    '[Bolachinhas Caseiras](https://www.letscozinha.com.br/ebooks/bolachinhas-caseiras.md) (R$ 19,99)'
  );
});

test('Markdown da receita traz o texto completo, autoria e similares', async () => {
  const markdown = await getRecipeMarkdown({
    recipe,
    author: 'Letícia Ferreira',
    similarRecipes: [{ nome: 'Bolo', slug: 'bolo' }],
  });

  expect(markdown).toContain('Toque final da Lets.');
  expect(markdown).toContain('- Autora: Letícia Ferreira');
  expect(markdown).toContain('- Publicada em: 2024-07-12');
  expect(markdown).toContain(
    '- [Bolo](https://www.letscozinha.com.br/receitas/bolo.md)'
  );
});

test('Markdown de e-books não leva o PDF', () => {
  expect(getEbookMarkdown(ebook) + getEbooksMarkdown([ebook])).not.toMatch(
    SECRETS
  );
});

test('Markdown da categoria conta as receitas', () => {
  const markdown = getCategoryMarkdown({
    category: {
      id: 1,
      documentId: 'c',
      nome: 'Páscoa ',
      slug: 'pascoa',
      descricao: '',
      updatedAt: '',
    },
    recipes: [recipe],
  });

  expect(markdown).toMatch(/^# Páscoa\n/);
  expect(markdown).toContain('- Receitas: 1');
});

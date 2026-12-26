import type { Category } from 'src/cms/categories';
import type { Ebook } from 'src/cms/ebooks';
import type { Recipe } from 'src/cms/recipes';
import { WEBSITE_NAME } from 'src/constants';
import { getUrl } from './getUrl';
import { getVisibleRecipe } from './publicContent';
import { getTimeLabels } from './recipeTimes';

/**
 * Versões em Markdown das páginas, para assistentes de IA. Mostram o mesmo
 * conteúdo da página: receita exclusiva sai só com o preview.
 */

const formatPrice = (price: number) =>
  `R$ ${price.toFixed(2).replace('.', ',')}`;

const formatDate = (date: string) => date.slice(0, 10);

/** Junta os blocos com uma linha em branco e descarta os vazios. */
const joinBlocks = (blocks: (string | false | null | undefined)[]) =>
  `${blocks.filter(Boolean).join('\n\n')}\n`;

const linkTo = (path: string, name: string) =>
  `[${name.trim()}](${getUrl(`${path}.md`)})`;

const listRecipes = (recipes: { nome: string; slug: string }[]) =>
  recipes
    .map(({ nome, slug }) => `- ${linkTo(`/receitas/${slug}`, nome)}`)
    .join('\n');

export const getRecipesMarkdown = (recipes: { nome: string; slug: string }[]) =>
  joinBlocks([
    `# Receitas - ${WEBSITE_NAME}`,
    `Total: ${recipes.length} receitas`,
    listRecipes(recipes),
  ]);

export const getRecipeMarkdown = async (args: {
  recipe: Recipe;
  author?: string;
  ebook?: Ebook | null;
  similarRecipes?: { nome: string; slug: string }[];
}) => {
  const { recipe, author, similarRecipes = [] } = args;
  const ebook = recipe.mostrar_ebook ?? args.ebook;
  const { sections, recipeYield, ...visible } = await getVisibleRecipe(recipe);

  const body = recipe.mostrar_ebook
    ? [
        '## Modo de preparo',
        sections.flatMap(({ steps }) => steps).join('\n\n'),
        'A receita completa está disponível exclusivamente no e-book abaixo.',
      ]
    : [recipe.receita?.trim()];

  return joinBlocks([
    `# ${recipe.nome}`,
    recipe.descricao || recipe.meta_descricao,
    [
      `- URL: ${getUrl(`/receitas/${recipe.slug}`)}`,
      ...(author ? [`- Autora: ${author}`] : []),
      `- Publicada em: ${formatDate(recipe.createdAt)}`,
      `- Atualizada em: ${formatDate(recipe.updatedAt)}`,
      ...getTimeLabels(visible).map((label) => `- ${label}`),
      ...(recipeYield ? [`- Rendimento: ${recipeYield}`] : []),
      ...(recipe.categorias?.length
        ? [
            `- Categorias: ${recipe.categorias
              .map(({ nome, slug }) => linkTo(`/categorias/${slug}`, nome))
              .join(', ')}`,
          ]
        : []),
    ].join('\n'),
    ...body,
    ...(ebook
      ? [
          `## ${recipe.mostrar_ebook ? 'E-book com a receita completa' : 'E-book recomendado'}`,
          `${linkTo(`/ebooks/${ebook.slug}`, ebook.titulo)}${
            ebook.preco ? ` (${formatPrice(ebook.preco)})` : ''
          }`,
          ebook.meta_descricao,
        ]
      : []),
    ...(similarRecipes.length
      ? ['## Receitas similares', listRecipes(similarRecipes)]
      : []),
  ]);
};

export const getCategoriesMarkdown = (categories: Category[]) =>
  joinBlocks([
    `# Categorias - ${WEBSITE_NAME}`,
    `Total: ${categories.length} categorias`,
    categories
      .map(
        ({ nome, slug, meta_descricao }) =>
          `- ${linkTo(`/categorias/${slug}`, nome)}${
            meta_descricao ? `: ${meta_descricao}` : ''
          }`
      )
      .join('\n'),
  ]);

export const getCategoryMarkdown = (args: {
  category: Category;
  recipes: { nome: string; slug: string }[];
}) =>
  joinBlocks([
    `# ${args.category.nome.trim()}`,
    args.category.meta_descricao,
    `- URL: ${getUrl(`/categorias/${args.category.slug}`)}\n- Receitas: ${args.recipes.length}`,
    '## Receitas',
    listRecipes(args.recipes),
  ]);

export const getEbooksMarkdown = (ebooks: Ebook[]) =>
  joinBlocks([
    `# E-books - ${WEBSITE_NAME}`,
    `Total: ${ebooks.length} e-books em PDF`,
    ebooks
      .map(
        ({ titulo, slug, subtitulo, preco }) =>
          `- ${linkTo(`/ebooks/${slug}`, titulo)}${
            subtitulo ? `: ${subtitulo}` : ''
          }${preco ? ` (${formatPrice(preco)})` : ''}`
      )
      .join('\n'),
  ]);

export const getEbookMarkdown = (ebook: Ebook) =>
  joinBlocks([
    `# ${ebook.titulo}`,
    ebook.subtitulo && `**${ebook.subtitulo}**`,
    ebook.meta_descricao,
    [
      `- URL: ${getUrl(`/ebooks/${ebook.slug}`)}`,
      '- Formato: PDF',
      ...(ebook.preco ? [`- Preço: ${formatPrice(ebook.preco)}`] : []),
      ...(ebook.checkout_url ? [`- Comprar: ${ebook.checkout_url}`] : []),
    ].join('\n'),
    ebook.pagina_website?.trim() || ebook.descricao,
  ]);

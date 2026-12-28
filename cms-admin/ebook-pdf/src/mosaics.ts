import type { Capitulo, EbookInput, Receita } from './types';

/**
 * Quais fotos cada página usa. A função só baixa estas: o container tem um
 * limite de chamadas à API, e foto fora da página só aumentaria o PDF.
 */

type WithSections = Pick<EbookInput, 'secoes' | 'capa' | 'autora'> &
  Pick<EbookInput, 'recomendados'>;

export type Mosaic = {
  /** Uma por célula, de cima para baixo; `null` deixa a célula vazia */
  cells: (string | null)[];
  width: string;
  height: string;
};

const isRecipe = (secao: EbookInput['secoes'][number]): secao is Receita =>
  secao.tipo === 'receita';

/** A primeira foto de cada receita, depois a segunda de cada uma, e assim por diante. */
const alternate = (recipes: Receita[], perRecipe: number) =>
  Array.from({ length: perRecipe }, (_, index) =>
    recipes.flatMap(({ fotos }) => fotos[index] ?? [])
  ).flat();

/** Mosaicos da capa, do que pede mais fotos ao que pede menos. */
const COVER_GRIDS = [
  { photos: 10, width: '34%', height: '25%' },
  { photos: 8, width: '50%', height: '25%' },
  { photos: 6, width: '50%', height: '33.34%' },
  { photos: 4, width: '50%', height: '50%' },
  { photos: 2, width: '100%', height: '50%' },
  { photos: 1, width: '100%', height: '100%' },
];

/** Fundo da capa: a foto escolhida ou um mosaico das receitas. */
export const getCoverMosaic = (ebook: WithSections): Mosaic | null => {
  if (ebook.capa) {
    return { cells: [ebook.capa], width: '100%', height: '100%' };
  }

  const photos = alternate(ebook.secoes.filter(isRecipe), 5);
  const grid = COVER_GRIDS.find((item) => photos.length >= item.photos);
  if (!grid) return null;

  const cells: Mosaic['cells'] = photos.slice(0, grid.photos);
  // Na grade de três colunas, o cartão do título cobre o meio da segunda
  if (grid.photos === 10) cells.splice(5, 0, null, null);

  return { cells, width: grid.width, height: grid.height };
};

/** As receitas de cada capítulo; as anteriores ao primeiro ficam sem capítulo. */
const groupByChapter = <Secao extends EbookInput['secoes'][number]>(
  secoes: Secao[]
) => {
  const groups: { chapter: Capitulo | null; recipes: Receita[] }[] = [];

  for (const secao of secoes as EbookInput['secoes']) {
    if (secao.tipo === 'capitulo') groups.push({ chapter: secao, recipes: [] });
    if (secao.tipo !== 'receita') continue;
    if (groups.length === 0) groups.push({ chapter: null, recipes: [] });
    groups.at(-1)!.recipes.push(secao);
  }

  return groups;
};

/** Até quatro fotos das receitas do capítulo. */
export const getChapterPhotos = (ebook: WithSections, chapter: Capitulo) => {
  const group = groupByChapter(ebook.secoes).find(
    (item) => item.chapter === chapter
  );

  return alternate(group?.recipes ?? [], 3).slice(0, 4);
};

/** Até cinco fotos de capa, alternando os capítulos. */
export const getFinalPhotos = (ebook: WithSections) => {
  const covers = groupByChapter(ebook.secoes).map(({ recipes }) =>
    recipes.flatMap(({ fotos }) => fotos[0] ?? [])
  );
  const longest = Math.max(0, ...covers.map(({ length }) => length));

  return Array.from({ length: longest }, (_, index) =>
    covers.flatMap((urls) => urls[index] ?? [])
  )
    .flat()
    .slice(0, 5);
};

/** Todas as fotos do e-book, sem repetição. */
export const getUsedPhotos = (ebook: WithSections): string[] => {
  const { secoes, autora, recomendados = [] } = ebook;

  return [
    ...new Set(
      [
        ...(getCoverMosaic(ebook)?.cells ?? []),
        ...secoes.flatMap((secao) => {
          if (secao.tipo === 'receita') return secao.fotos.slice(0, 1);
          return secao.tipo === 'capitulo'
            ? getChapterPhotos(ebook, secao)
            : [];
        }),
        ...getFinalPhotos(ebook),
        autora.sobre_mim ? autora.foto : undefined,
        ...recomendados.map(({ imagem }) => imagem),
      ].filter((url) => !!url)
    ),
  ] as string[];
};

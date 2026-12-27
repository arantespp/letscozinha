import { Vibrant } from 'node-vibrant/node';
import sharp from 'sharp';
import type { Api } from './api';
import { getUsedPhotos } from './mosaics';
import type { Cores, Ebook, EbookInput } from './types';

/** Tamanho das fotos no PDF, da melhor qualidade à que cabe em mais páginas. */
const SIZES = [
  { side: 1080, quality: 82 },
  { side: 800, quality: 75 },
  { side: 600, quality: 70 },
];

/**
 * Teto da soma das fotos. O site entrega o PDF por uma função da Vercel, que
 * responde até 4,5 MB; o que sobra é para fontes, logo e texto.
 */
const MAX_PHOTOS_BYTES = 3_500_000;

/** Chamadas simultâneas que a API aceita de uma execução, com folga. */
const CONCURRENCY = 5;

const CDN = 'https://cdn.lets.rocks/assets/';

const mapInBatches = async <T, R>(items: T[], run: (item: T) => Promise<R>) => {
  const results: R[] = [];
  for (let index = 0; index < items.length; index += CONCURRENCY) {
    results.push(
      ...(await Promise.all(items.slice(index, index + CONCURRENCY).map(run)))
    );
  }
  return results;
};

/** Foto do naturali (`/fotos/<id>.jpg` no site) ou do CDN do CMS antigo. */
const download = async (args: {
  api: Api;
  /** Ferramenta que baixa do CDN, que a imagem não alcança */
  baixar_foto_id: string;
  url: string;
}): Promise<Buffer> => {
  const { api, baixar_foto_id, url } = args;

  const fileId = /\/fotos\/(file_[A-Za-z0-9]+)\.jpg$/.exec(url)?.[1];
  if (fileId) return api.downloadFile(fileId);

  if (!url.startsWith(CDN))
    throw new Error(`Foto de origem desconhecida: ${url}`);
  const file = (await api.callTool(baixar_foto_id, {
    arquivo: url.slice(CDN.length),
  })) as { data_base64?: string };
  if (!file.data_base64) throw new Error(`A foto veio vazia: ${url}`);

  return Buffer.from(file.data_base64, 'base64');
};

const resize = (photo: Buffer, { side, quality }: (typeof SIZES)[number]) =>
  sharp(photo)
    // Pela orientação gravada na foto, que se perde ao regravar
    .rotate()
    .resize(side, side, { fit: 'inside', withoutEnlargement: true })
    .flatten({ background: '#ffffff' })
    .jpeg({ quality, mozjpeg: true })
    .toBuffer();

const shrink = async (photos: Buffer[]): Promise<Buffer[]> => {
  let resized: Buffer[] = [];
  for (const size of SIZES) {
    resized = await Promise.all(photos.map((photo) => resize(photo, size)));
    const total = resized.reduce((sum, { length }) => sum + length, 0);
    if (total <= MAX_PHOTOS_BYTES) break;
  }
  return resized;
};

const getColors = async (photo: Buffer): Promise<Cores> => {
  const sample = await sharp(photo)
    .resize(200, 200, { fit: 'inside', withoutEnlargement: true })
    .png()
    .toBuffer();
  const palette = await Vibrant.from(sample).quality(1).getPalette();

  return { clara: palette.LightVibrant?.hex, escura: palette.DarkVibrant?.hex };
};

/** Troca cada endereço de foto pela foto e tira as cores de cada receita. */
export const loadPhotos = async (args: {
  api: Api;
  baixar_foto_id: string;
  ebook: EbookInput;
}): Promise<Ebook> => {
  const { ebook } = args;
  const urls = getUsedPhotos(ebook);
  const originals = await mapInBatches(urls, (url) =>
    download({ ...args, url })
  );
  const resized = await shrink(originals);
  const photos = new Map(
    urls.map((url, index) => [
      url,
      `data:image/jpeg;base64,${resized[index].toString('base64')}`,
    ])
  );
  const get = (url?: string) => (url ? photos.get(url) : undefined);

  return {
    ...ebook,
    capa: get(ebook.capa),
    autora: { ...ebook.autora, foto: get(ebook.autora.foto) },
    recomendados: ebook.recomendados?.map((item) => ({
      ...item,
      imagem: get(item.imagem),
    })),
    secoes: await Promise.all(
      ebook.secoes.map(async (secao) => {
        if (secao.tipo !== 'receita') return secao;
        const main = originals[urls.indexOf(secao.fotos[0])];

        return {
          ...secao,
          // Só saem do PDF as que nenhuma página usa
          fotos: secao.fotos.flatMap((url) => get(url) ?? []),
          cores: main ? await getColors(main) : undefined,
        };
      })
    ),
  };
};

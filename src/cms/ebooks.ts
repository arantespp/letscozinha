import { getAllEbooks } from './naturali';
import type { CMSData, CMSImage } from './types';

export { getAllEbooks };

export type EbookAttributes = {
  titulo: string;
  createdAt: string;
  updatedAt: string;
  slug: string;
  documentId: string;
  publishedAt: string;
  versao: number;
  subtitulo: string;
  mensagem_final: string;
  mensagem_final_despedida: string | null;
  descricao: string;
  meta_descricao: string;
  keywords: string;
  pagina_website: string;
  imagem: CMSImage;
  pdf: {
    url: string;
    /** Arquivo do naturali com o PDF; vale no lugar da `url` */
    arquivo: string | null;
  };
  checkout_url: string | null;
  preco: number | null;
};

export type Ebook = CMSData<EbookAttributes>;

/** Minimal ebook data needed to render an EbookCard in any variant. */
export type EbookForCard = Pick<
  Ebook,
  | 'id'
  | 'documentId'
  | 'slug'
  | 'titulo'
  | 'subtitulo'
  | 'meta_descricao'
  | 'descricao'
  | 'preco'
  | 'imagem'
>;

export function pickEbookForCard(ebook: Ebook): EbookForCard {
  return {
    id: ebook.id,
    documentId: ebook.documentId,
    slug: ebook.slug,
    titulo: ebook.titulo,
    subtitulo: ebook.subtitulo,
    meta_descricao: ebook.meta_descricao,
    descricao: ebook.descricao,
    preco: ebook.preco,
    imagem: ebook.imagem,
  };
}

export const getEbook = async (args: { slug?: string }) => {
  const { allEbooks } = await getAllEbooks();

  const ebook = allEbooks.find((ebook) => ebook.slug === args.slug);

  return ebook || null;
};

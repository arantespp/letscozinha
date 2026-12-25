import { API_MAX_LIMIT, CMS_URL, cmsFetch } from './config';

import * as naturali from './naturali';
import qs from 'qs';
import type { CMSDataArrayResponse, CMSImage, CMSData } from './types';

export const EBOOK_POPULATE = ['imagem', 'pdf'];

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
  };
  checkout_url: string | null;
  preco: number | null;
};

export type CMSEbooksResponse = CMSDataArrayResponse<EbookAttributes>;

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

export const ebookQueryFilters = {
  imagem: {
    $notNull: true,
  },
  pdf: {
    $notNull: true,
  },
  checkout_url: {
    $notNull: true,
  },
  pagina_website: {
    $notNull: true,
  },
  descricao: {
    $notNull: true,
  },
};

const getAllEbooksWithoutCache = async () => {
  if (naturali.USE_NATURALI) return naturali.getAllEbooks();

  let allEbooks: Ebook[] = [];
  let page = 1;
  let pageCount = 1;

  const fetchPage = async () => {
    const query = qs.stringify({
      pagination: {
        page,
        pageSize: API_MAX_LIMIT,
      },
      populate: EBOOK_POPULATE,
      filters: {
        ...ebookQueryFilters,
      },
      sort: ['preco:desc'], // Ordenar por updatedAt (mais recente primeiro)
    });

    const response = await cmsFetch<CMSDataArrayResponse<EbookAttributes>>(
      `${CMS_URL}/api/lets-cozinha-ebooks?${query}`
    );

    return response;
  };

  do {
    const response = await fetchPage();
    allEbooks.push(...response.data);
    pageCount = response.meta?.pagination.pageCount || 1;
    page++;
  } while (page <= pageCount);

  return { allEbooks };
};

export const getAllEbooks = getAllEbooksWithoutCache;

export const getEbook = async (args: { slug?: string }) => {
  const { allEbooks } = await getAllEbooks();

  const ebook = allEbooks.find((ebook) => ebook.slug === args.slug);

  return ebook || null;
};

import { API_MAX_LIMIT, CMS_URL, cmsFetch } from './config';
import * as naturali from './naturali';
import qs from 'qs';
import type { CMSDataArrayResponse, CMSImages, CMSData } from './types';

type CategoryAttributes = {
  nome: string;
  slug: string;
  imagens?: CMSImages;
  updatedAt: string;
  descricao: string;
  meta_descricao?: string | null;
};

export type CMSCategoriesResponse = CMSDataArrayResponse<CategoryAttributes>;

export type Category = CMSData<CategoryAttributes>;

export type CategoryForCard = Omit<Category, 'descricao'>;

export const getCategories = async ({
  page = 1,
}: {
  page?: number | string;
}) => {
  const query = qs.stringify({
    pagination: {
      page,
      pageSize: API_MAX_LIMIT,
    },
    sort: ['nome:asc'],
    populate: ['imagens'],
  });

  const response = await cmsFetch<CMSCategoriesResponse>(
    `${CMS_URL}/api/lets-cozinha-categorias?${query}`
  );

  return response;
};

export const getAllCategories = async () => {
  if (naturali.USE_NATURALI) return naturali.getAllCategories();

  const allCategories = [];
  let page = 1;

  while (true) {
    const { data, meta } = await getCategories({ page });

    allCategories.push(...data);

    if (meta?.pagination.pageCount === page) {
      break;
    }

    page++;
  }

  return { allCategories };
};

/** Categorias para cards e listas, que não usam `descricao`. */
export const getCategoriesForCard = async (): Promise<CategoryForCard[]> => {
  if (naturali.USE_NATURALI) return naturali.getCategoriesForCard();

  return (await getAllCategories()).allCategories;
};

export const getCategory = async ({
  documentId,
  slug,
}: {
  documentId?: string;
  slug?: string;
}) => {
  const { allCategories } = await getAllCategories();
  return allCategories.find(
    (category) => category.documentId === documentId || category.slug === slug
  );
};

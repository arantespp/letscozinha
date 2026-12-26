import { getAllCategories } from './naturali';
import type { CMSData, CMSImages } from './types';

export { getAllCategories, getCategoriesForCard } from './naturali';

type CategoryAttributes = {
  nome: string;
  slug: string;
  imagens?: CMSImages;
  updatedAt: string;
  descricao: string;
  meta_descricao?: string | null;
};

export type Category = CMSData<CategoryAttributes>;

export type CategoryForCard = Omit<Category, 'descricao'>;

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

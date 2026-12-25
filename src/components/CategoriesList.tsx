import { CategoryTag } from 'src/components/CategoryTag';
import { type Category } from 'src/cms/categories';
import Link from 'next/link';
import Image from 'next/image';

export type CategoryWithCount = Category & { recipeCount: number };

const formatRecipeCount = (count: number) =>
  `${count} ${count === 1 ? 'receita' : 'receitas'}`;

export function CategoriesList({
  direction = 'column',
  displayStyle = 'default',
  limit,
  categories,
}: {
  direction?: 'row' | 'column';
  displayStyle?: 'default' | 'grid' | 'featured';
  limit?: number;
  categories: CategoryWithCount[];
}) {
  const sortedByCount = [...categories].sort(
    (a, b) => b.recipeCount - a.recipeCount
  );

  if (displayStyle === 'grid') {
    const categoriesToShow = limit
      ? sortedByCount.slice(0, limit)
      : sortedByCount;

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-md">
        {categoriesToShow.map((category) => (
          <Link
            key={category.documentId}
            href={`/categorias/${category.slug}`}
            className="group no-underline flex flex-col items-center text-center bg-muted hover:bg-primary/10 rounded-lg p-md transition-all duration-300 shadow-sm hover:shadow-md"
          >
            <div className="w-16 h-16 mb-sm rounded-full bg-primary/20 flex items-center justify-center text-2xl font-heading">
              {category.nome.charAt(0)}
            </div>
            <h3 className="text-lg font-heading mb-xs">{category.nome}</h3>
            <p className="text-text-light text-sm mb-0">
              {formatRecipeCount(category.recipeCount)}
            </p>
          </Link>
        ))}
      </div>
    );
  }

  if (displayStyle === 'featured') {
    const categoriesToShow = limit
      ? sortedByCount.slice(0, limit)
      : sortedByCount;

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-lg">
        {categoriesToShow.map((category) => (
          <Link
            key={category.documentId}
            href={`/categorias/${category.slug}`}
            className="group no-underline block relative overflow-hidden rounded-lg aspect-[4/3] shadow-md hover:shadow-lg transition-all duration-300"
          >
            <div className="absolute inset-0 bg-gradient-to-t from-text-dark/90 via-text-dark/40 to-transparent z-10"></div>

            {category.imagens?.[0] ? (
              <Image
                src={category.imagens[0].url}
                alt={category.nome}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 33vw"
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-primary/30 to-secondary/20"></div>
            )}

            <div className="absolute bottom-0 left-0 right-0 p-md z-20">
              <h3 className="text-xl font-heading text-neutral mb-xs">
                {category.nome}
              </h3>
              <div className="flex items-center">
                <span className="text-sm font-medium text-neutral/90">
                  {formatRecipeCount(category.recipeCount)}
                </span>
                <span className="ml-auto text-primary group-hover:translate-x-1 transition-transform">
                  →
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    );
  }

  const className =
    direction === 'column' ? 'flex flex-col' : 'flex flex-row flex-wrap gap-sm';

  const categoriesToShow = limit ? sortedByCount.slice(0, limit) : categories;

  return (
    <div className={className}>
      {categoriesToShow.map((category) => (
        <div key={category.documentId}>
          <CategoryTag {...category} />
        </div>
      ))}
    </div>
  );
}

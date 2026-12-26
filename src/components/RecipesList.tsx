import { ItemList } from 'schema-dts';
import { JsonLd } from './JsonLd';
import { Pagination, type PaginationProps } from './Pagination';
import { getRecipeUrl } from 'src/methods/getRecipeUrl';
import RecipeCard from './RecipeCard';
import type { RecipeForCard } from 'src/methods/publicContent';

type RecipesListProps = {
  addCarouselSchema?: boolean;
  firstRecipePriority?: boolean;
  recipes: RecipeForCard[];
  pagination?: PaginationProps;
  /** Variant of the recipe cards */
  variant?: 'default' | 'compact';
  /** Colunas do variant `compact` no desktop */
  desktopColumns?: 3 | 4;
};

export function RecipesList(props: RecipesListProps) {
  const recipesCarouselSchema: ItemList = {
    '@type': 'ItemList',
    itemListElement: props.recipes.map((recipe, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: getRecipeUrl(recipe),
    })),
  };

  const isCompact = props.variant === 'compact';

  // Grid classes based on variant
  const gridClasses = isCompact
    ? `grid grid-cols-2 ${props.desktopColumns === 4 ? 'md:grid-cols-4' : 'md:grid-cols-3'} gap-sm lg:gap-md`
    : 'grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-md';

  return (
    <section className="">
      {props.addCarouselSchema && <JsonLd schema={recipesCarouselSchema} />}
      <div className={gridClasses}>
        {props.recipes.map((recipe, index) => {
          const priority = index === 0 && props.firstRecipePriority;
          return (
            <RecipeCard
              priority={priority}
              key={recipe.id}
              recipe={recipe}
              variant={props.variant}
            />
          );
        })}
      </div>
      {props.pagination && (
        <div className="mt-lg">
          <Pagination {...props.pagination} />
        </div>
      )}
    </section>
  );
}

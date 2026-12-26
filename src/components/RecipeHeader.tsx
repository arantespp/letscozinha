import { Breadcrumbs } from './Breadcrumbs';
import { ExpandableText } from './ExpandableText';
import { LinkButton } from './LinkButton';
import { RecipeFacts, type RecipeSummary } from './RecipeFacts';
import { RecipeImages } from './RecipeImages';
import { formatPrice } from 'src/methods/formatPrice';
import { trackEbookClick } from 'src/methods/trackEvent';
import type { PublicRecipe } from 'src/methods/publicContent';

/**
 * Topo da receita. No mobile: título, foto e resumo, para o prato aparecer na
 * primeira tela. No desktop, a foto fica ao lado do texto.
 */
export function RecipeHeader({
  recipe,
  summary,
}: {
  recipe: PublicRecipe;
  /** Nulo nas receitas exclusivas, que só mostram uma prévia */
  summary: RecipeSummary | null;
}) {
  const ebook = recipe.mostrar_ebook;
  const images =
    recipe.imagens?.map((img, index) => ({
      ...img,
      alt:
        img.alternativeText ||
        img.alt ||
        (index === 0 ? recipe.nome : `${recipe.nome}, foto ${index + 1}`),
    })) || [];
  const hasImages = images.length > 0;

  return (
    <header>
      <Breadcrumbs
        items={[
          { name: 'Home', href: '/' },
          { name: 'Receitas', href: '/receitas' },
          { name: recipe.nome },
        ]}
      />
      <div
        className={`mt-2 md:mt-sm grid gap-sm md:gap-x-xl ${hasImages ? 'md:grid-cols-2 md:grid-rows-[auto_1fr]' : 'max-w-article'}`}
      >
        <div>
          <h1 className="mb-2 md:mb-sm text-2xl md:text-3xl lg:text-4xl font-bold">
            {recipe.nome}
          </h1>
          {recipe.descricao && (
            <ExpandableText>{recipe.descricao}</ExpandableText>
          )}
        </div>

        {hasImages && (
          <div className="min-w-0 md:col-start-2 md:row-start-1 md:row-span-2">
            <RecipeImages images={images} />
          </div>
        )}

        <div>
          {summary && <RecipeFacts {...summary} />}
          {ebook && (
            <div>
              <p className="mb-2 text-text-light">
                Receita completa no e-book{' '}
                <strong className="text-text-dark">{ebook.titulo}</strong>
              </p>
              <LinkButton
                href={`/ebooks/${ebook.slug}`}
                onClick={() =>
                  trackEbookClick({
                    ebook: ebook.slug,
                    placement: 'receita-exclusiva-topo',
                  })
                }
                className="min-h-[48px] px-md font-semibold md:w-fit"
              >
                {ebook.preco
                  ? `Ver e-book por ${formatPrice(ebook.preco)}`
                  : 'Ver e-book'}
              </LinkButton>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

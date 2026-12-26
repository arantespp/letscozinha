import Image from 'next/image';
import Link from 'next/link';
import { Card } from './Card';
import { LinkButton } from './LinkButton';
import logo from '../../public/logo.webp';
import type { EbookForCard } from 'src/cms/ebooks';
import { formatList } from 'src/methods/formatList';
import { formatPrice } from 'src/methods/formatPrice';
import { trackEbookClick } from 'src/methods/trackEvent';

/** Receitas citadas; mais que isso vira uma lista que ninguém lê */
const MAX_RECIPES = 4;
/** Com uma só, a descrição do e-book diz mais */
const MIN_RECIPES = 2;

/**
 * E-book recomendado logo após o modo de preparo: capa ao lado do texto, para
 * a oferta inteira caber na tela do celular.
 */
export function RecipeEbookOffer({
  ebook,
  exclusiveRecipes,
}: {
  ebook: EbookForCard;
  /** Nomes das receitas que só o e-book traz completas */
  exclusiveRecipes: string[];
}) {
  const href = `/ebooks/${ebook.slug}`;
  const onClick = () =>
    trackEbookClick({ ebook: ebook.slug, placement: 'receita' });

  return (
    <Card variant="newsletter" className="border-2 border-primary/20">
      <div className="grid grid-cols-[7rem_1fr] md:grid-cols-[11rem_1fr] md:grid-rows-[auto_auto_1fr] gap-sm md:gap-x-md">
        <Link href={href} onClick={onClick} className="md:row-span-3">
          <Image
            src={ebook.imagem?.url || logo}
            alt={`Capa do e-book: ${ebook.titulo}`}
            width={352}
            height={493}
            sizes="(max-width: 767px) 112px, 176px"
            className="w-full h-auto rounded-md shadow-md"
          />
        </Link>
        <div>
          <p className="mb-xs text-sm font-medium text-text-light">
            E-book da Lets em PDF
          </p>
          <h2 className="mb-xs text-xl md:text-3xl leading-tight">
            {ebook.titulo}
          </h2>
          {ebook.subtitulo && (
            <p className="mb-0 text-sm md:text-base italic text-text-light">
              {ebook.subtitulo}
            </p>
          )}
        </div>
        <p className="mb-0 max-md:col-span-2 text-sm md:text-base">
          {exclusiveRecipes.length >= MIN_RECIPES ? (
            <>
              Receitas completas só no e-book:{' '}
              <strong>
                {formatList(exclusiveRecipes.slice(0, MAX_RECIPES))}
              </strong>
              .
            </>
          ) : (
            ebook.meta_descricao || ebook.descricao
          )}
        </p>
        <LinkButton
          href={href}
          onClick={onClick}
          className="min-h-[48px] max-md:col-span-2 px-md font-semibold md:self-start md:justify-self-start md:px-xl"
        >
          {ebook.preco
            ? `Ver e-book por ${formatPrice(ebook.preco)}`
            : 'Ver e-book'}
        </LinkButton>
      </div>
    </Card>
  );
}

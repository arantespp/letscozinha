import { LinkButton } from './LinkButton';
import Image from 'next/image';
import Link from 'next/link';

type EbooksCTAProps = {
  /** Foto da Lets; sem ela, só o texto aparece */
  imageUrl?: string;
};

/**
 * Chamada final da home, que leva à lista de e-books (Peak-End Rule).
 *
 * @example
 * <EbooksCTA imageUrl={letsProfileImageUrl} />
 */
export function EbooksCTA({ imageUrl }: EbooksCTAProps) {
  return (
    <section className="my-lg md:my-xl overflow-hidden md:px-0">
      <div className="bg-gradient-to-r from-primary/20 to-accent/20 rounded-xl p-md md:p-xl relative">
        <div className="grid md:grid-cols-2 gap-lg md:gap-xl items-center">
          <div className="flex flex-col gap-md text-center md:text-left">
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-0">
              Leve as Receitas da Lets para a sua Cozinha
            </h2>
            <p className="text-base md:text-lg">
              Conheça todos os e-books em PDF e escolha o que combina com você.
            </p>
            <LinkButton
              href="/ebooks"
              className="font-semibold text-lg px-md sm:px-xl py-md min-h-[44px] w-full sm:w-auto sm:self-center md:self-start"
            >
              Ver todos os e-books
            </LinkButton>
          </div>

          {imageUrl && (
            <div className="relative mx-auto mt-md md:mt-0">
              <Link href="/conheca-a-lets" className="block">
                <div className="relative aspect-square w-52 md:w-64 lg:w-80 overflow-hidden rounded-full cursor-pointer hover:scale-105 transition-transform duration-300">
                  <div className="absolute inset-0 border-6 md:border-8 border-neutral rounded-full z-10" />
                  <Image
                    src={imageUrl}
                    alt="Cozinhando com a Lets"
                    fill
                    sizes="(max-width: 640px) 208px, (max-width: 768px) 256px, 320px"
                    className="object-cover"
                    priority={false}
                  />
                </div>
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

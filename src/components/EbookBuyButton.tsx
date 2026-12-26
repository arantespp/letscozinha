import { LinkButton } from './LinkButton';
import { trackEvent } from 'src/methods/trackEvent';

const isHotmart = (url: string) => {
  try {
    return /(^|\.)hotmart\.com$/.test(new URL(url).hostname);
  } catch {
    return false;
  }
};

/**
 * Botão de compra do e-book, com o aviso de que o pagamento abre em outra aba.
 */
export function EbookBuyButton({
  checkoutUrl,
  ebookSlug,
}: {
  /** Endereço do checkout; sem ele, nada é exibido */
  checkoutUrl: string | null;
  /** Identifica o e-book na medição de cliques */
  ebookSlug: string;
}) {
  if (!checkoutUrl) return null;

  return (
    <div>
      <LinkButton
        href={checkoutUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent('clique_comprar', { ebook: ebookSlug })}
        className="min-h-[44px] px-lg py-md text-lg font-semibold"
      >
        Comprar Agora
      </LinkButton>
      <p className="mt-2 mb-0 text-sm text-text-light text-center">
        {isHotmart(checkoutUrl)
          ? 'Pagamento pela Hotmart, em uma nova aba'
          : 'O pagamento abre em uma nova aba'}
      </p>
    </div>
  );
}

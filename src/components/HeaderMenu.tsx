'use client';

import * as React from 'react';
import { BarsIcon, SearchIcon, XMarkIcon } from 'src/icons/icons';
import { HeaderNav } from './HeaderNav';
import { HeaderSearch } from './HeaderSearch';
import Image from 'next/image';
import Link from 'next/link';
import logo from 'public/logo-texto.png';

const iconButtonClass =
  'size-11 flex items-center justify-center text-text-dark rounded-full hover:bg-gray-100';

/**
 * Menu do mobile: busca e navegação em um painel lateral. A lupa abre o mesmo
 * painel com o cursor na busca.
 *
 * Usa `<dialog>` modal: ele abre acima da página inteira, mesmo dentro do
 * header com `backdrop-blur`, prende o foco, fecha com Esc e devolve o foco ao
 * botão.
 */
export function HeaderMenu() {
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = React.useState(false);

  React.useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const open = () => {
    dialogRef.current?.showModal();
    setIsOpen(true);
  };

  const openSearch = () => {
    open();
    dialogRef.current?.querySelector('input')?.focus();
  };

  const close = () => dialogRef.current?.close();

  // O painel cobre o dialog inteiro: um clique no próprio dialog é no fundo
  const handleClick = (event: React.MouseEvent<HTMLDialogElement>) => {
    const target = event.target as HTMLElement;
    if (target === event.currentTarget || target.closest('a')) close();
  };

  return (
    <div className="flex items-center">
      <button
        type="button"
        onClick={openSearch}
        className={iconButtonClass}
        aria-label="Buscar receitas"
        aria-haspopup="dialog"
      >
        <SearchIcon className="text-xl" />
      </button>

      <button
        type="button"
        onClick={open}
        className={iconButtonClass}
        aria-label="Abrir menu"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        <BarsIcon className="text-2xl" />
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Menu"
        onClick={handleClick}
        onClose={() => setIsOpen(false)}
        className="m-0 ml-auto h-full max-h-full w-72 max-w-full bg-white shadow-lg backdrop:bg-black/70"
      >
        <div className="min-h-full flex flex-col">
          <div className="p-4 border-b flex items-center justify-between">
            <Link href="/">
              <Image src={logo} alt="Lets Cozinha" height={40} quality={100} />
            </Link>

            <button
              type="button"
              onClick={close}
              className={iconButtonClass}
              aria-label="Fechar menu"
            >
              <XMarkIcon className="text-xl" />
            </button>
          </div>

          <div className="flex-1 p-4 flex flex-col gap-sm">
            <HeaderSearch onSearch={close} />
            <HeaderNav isColumn itemsStart />
          </div>
        </div>
      </dialog>
    </div>
  );
}

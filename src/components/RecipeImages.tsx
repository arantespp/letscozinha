'use client';

import { getOptimizedImageProps } from 'src/methods/generateNextImageSizesString';
import Image from 'next/image';
import { useState, useCallback, useEffect, useRef } from 'react';
import { CMSImages } from 'src/cms/types';

// Configurações de tamanho específicas para imagens de receitas
const mainImageSizes = [
  { maxWidth: '640px', size: '95vw' }, // Mobile
  { maxWidth: '768px', size: '90vw' }, // Tablet pequeno
  { maxWidth: '1280px', size: '65vw' }, // Tablet grande e desktop pequeno
  { size: '824px' }, // Desktop (largura da coluna de conteúdo)
];

export function RecipeImages({ images }: { images: CMSImages }) {
  const [activeImage, setActiveImage] = useState(0);
  const thumbnailsContainerRef = useRef<HTMLDivElement>(null);
  const thumbnailRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);

  // Rola só a faixa de miniaturas: `scrollIntoView` rolaria a página junto
  useEffect(() => {
    const container = thumbnailsContainerRef.current;
    const thumbnail = thumbnailRefs.current[activeImage];
    if (!container || !thumbnail) return;

    container.scrollTo({
      left:
        thumbnail.offsetLeft -
        (container.clientWidth - thumbnail.clientWidth) / 2,
      behavior: 'smooth',
    });
  }, [activeImage]);

  const showPrevious = useCallback(() => {
    setActiveImage((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  }, [images.length]);

  const showNext = useCallback(() => {
    setActiveImage((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  }, [images.length]);

  // Handlers para touch/swipe na imagem principal
  const handleTouchStart = useCallback(
    (event: React.TouchEvent) => {
      if (images.length <= 1) return;

      const touch = event.touches[0];
      touchStartX.current = touch.clientX;
      touchStartY.current = touch.clientY;
    },
    [images.length]
  );

  const handleTouchEnd = useCallback(
    (event: React.TouchEvent) => {
      if (images.length <= 1) return;

      const touch = event.changedTouches[0];
      const deltaX = touch.clientX - touchStartX.current;
      const deltaY = touch.clientY - touchStartY.current;

      // Verifica se o movimento é mais horizontal que vertical (swipe horizontal)
      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 50) {
        if (deltaX > 0) {
          // Swipe para a direita - imagem anterior
          showPrevious();
        } else {
          // Swipe para a esquerda - próxima imagem
          showNext();
        }
      }
    },
    [images.length, showNext, showPrevious]
  );

  if (images.length === 0) {
    return null;
  }

  // Utilizando a nova função para obter props otimizadas para a imagem principal
  const activeImageData = images[activeImage];
  const mainImageProps = getOptimizedImageProps(activeImageData, {
    defaultWidth: 824,
    defaultHeight: 618, // proporção 4:3
    priority: true,
    quality: 85,
    customSizes: mainImageSizes,
    useDefaultSizes: false,
  });

  const alt = images[activeImage].alt || `Imagem ${activeImage + 1} da receita`;

  return (
    <div className="flex flex-col gap-sm">
      {/* Indicador de posição (Hick's Law - clareza de contexto) */}
      {images.length > 1 && (
        <div className="flex justify-between items-center mb-xs">
          <span className="text-sm text-text-light" aria-live="polite">
            {activeImage + 1} de {images.length}
          </span>
          <div className="text-xs text-text-light">
            Deslize ou toque nas laterais para navegar
          </div>
        </div>
      )}

      {/* Main image display */}
      <div
        className="aspect-[4/3] relative rounded-lg overflow-hidden shadow-sm group"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <Image
          className="object-cover object-center transition-all duration-300 group-hover:scale-[1.02]"
          src={activeImageData.url}
          alt={alt}
          {...mainImageProps}
        />

        {/* Botões invisíveis sobre as laterais; o centro não tem ação */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={showPrevious}
              className="absolute left-0 top-0 w-2/5 h-full z-10 cursor-pointer rounded-lg focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-primary"
              aria-label="Imagem anterior"
            />

            <button
              type="button"
              onClick={showNext}
              className="absolute right-0 top-0 w-2/5 h-full z-10 cursor-pointer rounded-lg focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-primary"
              aria-label="Próxima imagem"
            />

            {/* Indicadores visuais sutis nas zonas (apenas em hover no desktop) */}
            <div className="absolute left-0 top-0 w-2/5 h-full bg-gradient-to-r from-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity hidden sm:block pointer-events-none" />
            <div className="absolute right-0 top-0 w-2/5 h-full bg-gradient-to-l from-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity hidden sm:block pointer-events-none" />
          </>
        )}
      </div>

      {/* Thumbnails - Implementação Limpa e Simples */}
      {images.length > 1 && (
        <div
          ref={thumbnailsContainerRef}
          className="relative flex gap-4 overflow-x-auto py-3 px-2"
        >
          {images.map((image, index) => {
            const isActive = activeImage === index;

            return (
              <button
                type="button"
                key={image.url}
                ref={(el) => {
                  thumbnailRefs.current[index] = el;
                }}
                className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden cursor-pointer transition-all duration-200 mb-xs ${
                  isActive
                    ? 'ring-4 ring-primary ring-offset-2 transform scale-105'
                    : 'opacity-60 hover:opacity-100 hover:transform hover:scale-105'
                }`}
                onClick={() => setActiveImage(index)}
                aria-label={`Ver foto ${index + 1} de ${images.length}`}
                aria-current={isActive}
              >
                <Image
                  src={image.formats?.thumbnail?.url || image.url}
                  alt=""
                  width={80}
                  height={80}
                  className="w-full h-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

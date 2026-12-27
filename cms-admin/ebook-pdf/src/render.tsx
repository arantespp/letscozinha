import { Font, renderToBuffer } from '@react-pdf/renderer';
import path from 'node:path';
import { EbookDocument } from './EbookDocument';
import { ASSETS_DIR, THEME } from './theme';
import type { Ebook, Summary } from './types';

const registerFamily = (family: string, prefix: string) => {
  const src = (style: string) =>
    path.join(ASSETS_DIR, 'fonts', `${prefix}-${style}.ttf`);

  Font.register({
    family,
    fonts: [
      { src: src('Regular'), fontWeight: 'normal', fontStyle: 'normal' },
      { src: src('Bold'), fontWeight: 'bold', fontStyle: 'normal' },
      { src: src('Italic'), fontWeight: 'normal', fontStyle: 'italic' },
    ],
  });
};

registerFamily(THEME.fonts.heading, 'PlayfairDisplay');
registerFamily(THEME.fonts.body, 'Lora');

// A hifenização do react-pdf segue o inglês
Font.registerHyphenationCallback((word) => [word]);

/**
 * Desenha duas vezes: a primeira descobre em que página cai cada seção, e a
 * segunda sai com o índice preenchido. Um índice de mais de uma página empurra
 * as seções, então repete até os números pararem de mudar.
 */
export const renderEbook = async (ebook: Ebook) => {
  let known: Summary = [];

  for (let attempt = 1; ; attempt++) {
    const found: Summary = [];
    const pdf = await renderToBuffer(
      <EbookDocument ebook={ebook} summary={known} found={found} />
    );
    const settled =
      JSON.stringify(found) === JSON.stringify(known) || attempt === 4;
    if (settled) return { pdf, summary: found };
    known = found;
  }
};

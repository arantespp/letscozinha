const MAX_LENGTH = 160;

/** Descrição em uma linha, cortada no fim de uma palavra se for longa. */
export const getMetaDescription = (text?: string | null) => {
  const line = (text ?? '').replace(/\s+/g, ' ').trim();
  if (line.length <= MAX_LENGTH) return line;

  const cut = line.slice(0, MAX_LENGTH);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,.;:–-]+$/, '')}…`;
};

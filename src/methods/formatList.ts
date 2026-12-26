const listFormat = new Intl.ListFormat('pt-BR', { type: 'conjunction' });

/** Ex.: ["Banoffe", "Pavetone", "Sorvetone"] → "Banoffe, Pavetone e Sorvetone" */
export const formatList = (items: string[]) => listFormat.format(items);

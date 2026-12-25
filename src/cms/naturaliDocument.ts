/**
 * Formato de um documento de conteúdo no naturali, compartilhado pelo site
 * (leitura) e pelo MCP de admin em `cms-admin/` (escrita).
 */

/**
 * O que vem antes deste marcador (nome, descrição, categorias) existe para a
 * busca semântica; o que vem depois é o corpo exibido na página.
 */
export const BODY_MARKER = '<!-- corpo -->';

/** Pasta dos arquivos de foto; `/fotos/<id>.jpg` no site só serve o que está nela. */
export const PHOTOS_DIR = '/fotos';

export const getDocumentBody = (content: string | null | undefined) =>
  (content ?? '').split(BODY_MARKER).pop()!.trim();

export const buildRecipeContent = (args: {
  nome: string;
  descricao: string;
  /** Nomes, e não slugs, das categorias */
  categorias: string[];
  receita: string;
}) =>
  [
    `# ${args.nome}`,
    args.descricao,
    args.categorias.length > 0
      ? `Categorias: ${args.categorias.join(', ')}`
      : '',
    BODY_MARKER,
    args.receita.trim(),
  ]
    .filter(Boolean)
    .join('\n\n');

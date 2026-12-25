/**
 * Contrato entre o MCP de admin, que cria o link de envio, e a página
 * `/enviar-fotos`, que o abre. Os dados vão no fragmento da URL, que o
 * navegador não manda a servidor nenhum.
 */

/** Teto de cada foto: em base64, ela precisa caber na resposta de 1 MB da API. */
export const MAX_PHOTO_BYTES = 700_000;

export type PhotoUpload = {
  projectId: string;
  /** Um por foto, de uso único */
  tokens: string[];
};

export const buildUploadHash = ({ projectId, tokens }: PhotoUpload) =>
  `#p=${projectId}&t=${tokens.join(',')}`;

export const parseUploadHash = (hash: string): PhotoUpload | null => {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const projectId = params.get('p') ?? '';
  const tokens = (params.get('t') ?? '').split(',').filter(Boolean);

  // Só caracteres de id: o link vem de fora e entra no caminho da API
  const isId = (value: string) => /^[A-Za-z0-9_.-]+$/.test(value);
  if (!isId(projectId) || tokens.length === 0 || !tokens.every(isId)) {
    return null;
  }

  return { projectId, tokens };
};

export const getUploadUrl = (projectId: string, token: string) =>
  `https://api.naturali.ai/v1/projects/${projectId}/files/upload/${token}`;

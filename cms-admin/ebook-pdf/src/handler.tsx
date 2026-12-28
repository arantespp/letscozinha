import { type Access, createApi } from './api';
import { loadPhotos } from './photos';
import { renderEbook } from './render';
import type { PdfInput, PdfOutput } from './types';

/** Função do naturali: desenha o PDF de um e-book e o guarda nos arquivos. */
export const handler = async (event: {
  input: PdfInput;
  api: Access;
}): Promise<PdfOutput> => {
  const { ebook, pasta, arquivo, baixar_foto_id } = event.input;
  const api = createApi(event.api);

  const { pdf, summary } = await renderEbook(
    await loadPhotos({ api, baixar_foto_id, ebook })
  );

  const { id } = await api.uploadFile({
    prefix: pasta,
    filename: `${arquivo}.pdf`,
    content: pdf,
  });

  return {
    arquivo_id: id,
    bytes: pdf.length,
    indice: summary.map(({ title, pageNumber }) => ({
      titulo: title,
      pagina: pageNumber,
    })),
  };
};

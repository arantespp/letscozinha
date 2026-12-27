import { type Access, createApi } from './api';
import { loadPhotos } from './photos';
import { renderEbook } from './render';
import type { PdfInput, PdfOutput } from './types';

/** Cada envio leva até 1 MB, com o formulário incluído. */
const PART_BYTES = 1_000_000;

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

  const partes: string[] = [];
  for (let start = 0; start < pdf.length; start += PART_BYTES) {
    const { id } = await api.uploadFile({
      prefix: pasta,
      filename: `${arquivo}-${partes.length + 1}.pdf`,
      content: pdf.subarray(start, start + PART_BYTES),
    });
    partes.push(id);
  }

  return {
    partes,
    bytes: pdf.length,
    indice: summary.map(({ title, pageNumber }) => ({
      titulo: title,
      pagina: pageNumber,
    })),
  };
};

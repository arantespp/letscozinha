import type { NextApiRequest, NextApiResponse } from 'next';
import { getEbook } from 'src/cms/ebooks';
import { getEbookPdf } from 'src/cms/naturali';

const loadPdf = async ({ url, partes }: { url: string; partes: string[] }) => {
  if (partes.length > 0) return getEbookPdf(partes);

  const response = await fetch(url);
  return response.ok ? Buffer.from(await response.arrayBuffer()) : null;
};

/** PDF do e-book. Muda de conteúdo a cada versão, por isso o cache é curto. */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { slug } = req.query as { slug: string };

  const ebook = await getEbook({ slug });

  if (!ebook?.pdf.url && !ebook?.pdf.partes.length) {
    return res.status(404).send('Ebook não encontrado');
  }

  try {
    const pdf = await loadPdf(ebook.pdf);

    if (!pdf) {
      return res.status(404).send('Arquivo não encontrado');
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${slug}.pdf"`);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(pdf);
  } catch (error) {
    console.error('Erro ao baixar o arquivo:', error);
    res.status(500).send('Erro interno ao baixar o arquivo');
  }
}

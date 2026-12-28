import type { NextApiRequest, NextApiResponse } from 'next';
import { getEbook } from 'src/cms/ebooks';
import { getEbookPdf } from 'src/cms/naturali';
import { verifyEbookToken } from 'src/methods/ebookLink';

const loadPdf = async ({ url, partes }: { url: string; partes: string[] }) => {
  if (partes.length > 0) return getEbookPdf(partes);

  const response = await fetch(url);
  return response.ok ? Buffer.from(await response.arrayBuffer()) : null;
};

/**
 * PDF do e-book, só para quem tem um link de `/api/ebooks/link`: o arquivo é o
 * produto à venda, e o comprador o recebe pela Hotmart.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { slug, token } = req.query as { slug: string; token?: string };

  res.setHeader('Cache-Control', 'private, no-store');

  if (!token || !(await verifyEbookToken({ token, slug }))) {
    return res.status(403).send('Link inválido ou vencido');
  }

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
    res.send(pdf);
  } catch (error) {
    console.error('Erro ao baixar o arquivo:', error);
    res.status(500).send('Erro interno ao baixar o arquivo');
  }
}

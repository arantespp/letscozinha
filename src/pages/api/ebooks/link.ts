import type { NextApiRequest, NextApiResponse } from 'next';
import { getEbookLink } from 'src/methods/ebookLink';
import { readToolCall } from 'src/methods/readToolCall';

export const config = { api: { bodyParser: false } };

/**
 * Cria o link de download de um e-book. Quem chama é a ferramenta
 * `criar-link-do-ebook`, declarada em `cms-admin/template.yaml`.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const input = await readToolCall<{ slug?: string }>(req, '/api/ebooks/link');
  if (!input) return res.status(401).json({ error: 'Unauthorized' });
  if (!input.slug) return res.status(400).json({ error: 'Falta o slug' });

  return res.status(200).json({ link: await getEbookLink(input.slug) });
}

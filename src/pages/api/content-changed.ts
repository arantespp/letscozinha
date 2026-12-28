import type { NextApiRequest, NextApiResponse } from 'next';
import { LISTING_TTL_MS, getPathsToRevalidate } from 'src/cms/naturali';
import { readToolCall } from 'src/methods/readToolCall';

export const config = { api: { bodyParser: false } };

/**
 * Regenera as páginas de um documento quando ele muda no naturali. Quem chama é
 * o gatilho `atualizar-site`, declarado em `cms-admin/template.yaml`.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const event = await readToolCall<{
    data?: Parameters<typeof getPathsToRevalidate>[0];
  }>(req, '/api/content-changed');
  if (!event) return res.status(401).json({ error: 'Unauthorized' });

  const paths = getPathsToRevalidate(event.data ?? {});

  if (paths.length > 0) {
    await new Promise((resolve) => setTimeout(resolve, LISTING_TTL_MS));
  }

  const results = await Promise.allSettled(
    paths.map((path) => res.revalidate(path))
  );
  const failed = paths.filter(
    (_, index) => results[index].status === 'rejected'
  );
  if (failed.length > 0) console.error('revalidate error:', failed);

  return res.status(failed.length > 0 ? 500 : 200).json({ paths, failed });
}

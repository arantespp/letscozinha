import type { NextApiRequest, NextApiResponse } from 'next';
import { LISTING_TTL_MS, getPathsToRevalidate } from 'src/cms/naturali';
import { getUrl } from 'src/methods/getUrl';
import {
  TOOL_ASSERTION_HEADER,
  verifyToolAssertion,
} from 'src/methods/verifyToolAssertion';

/** A assinatura cobre os bytes exatos do corpo, que o parser do Next descarta. */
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

  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const rawBody = Buffer.concat(chunks);

  const isFromNaturali = await verifyToolAssertion({
    assertion: String(req.headers[TOOL_ASSERTION_HEADER] ?? ''),
    rawBody,
    url: getUrl('/api/content-changed'),
    projectId: process.env.NATURALI_PROJECT_ID,
  });
  if (!isFromNaturali) return res.status(401).json({ error: 'Unauthorized' });

  const { data } = JSON.parse(rawBody.toString()) as {
    data?: Parameters<typeof getPathsToRevalidate>[0];
  };
  const paths = getPathsToRevalidate(data ?? {});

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

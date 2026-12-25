import type { NextApiRequest, NextApiResponse } from 'next';
import { LISTING_TTL_MS, getPathsToRevalidate } from 'src/cms/naturali';

const LETS_COZINHA_API_KEY = process.env.LETS_COZINHA_API_KEY;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (req.headers['x-api-key'] !== LETS_COZINHA_API_KEY) {
    return res.status(401).send('Unauthorized');
  }

  const { data, tags, ...body } = req.body as {
    paths?: string[];
    tags?: string[];
    /** Documento de um evento `documents.*` do naturali */
    data?: Parameters<typeof getPathsToRevalidate>[0];
  };

  if (data) {
    await new Promise((resolve) => setTimeout(resolve, LISTING_TTL_MS));
  }

  const paths = data ? getPathsToRevalidate(data) : body.paths;

  if (!paths && !tags) {
    return res.status(400).json({
      revalidated: false,
      now: Date.now(),
      message: 'Missing paths or tags to revalidate',
    });
  }

  try {
    for (const path of paths || []) {
      await res.revalidate(path);
    }

    return res.json({ success: true, now: Date.now(), paths, tags });
  } catch (error) {
    return res.status(500).json({ error: String(error) });
  }
}

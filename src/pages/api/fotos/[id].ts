import type { NextApiRequest, NextApiResponse } from 'next';
import { getPhoto } from 'src/cms/naturali';
import { setUnavailable } from 'src/methods/httpCache';

/** Fotos enviadas pelo admin, servidas em `/fotos/<id>.jpg` (next.config.mjs). */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    const photo = await getPhoto(String(req.query.id));
    if (!photo) return res.status(404).send('Not found');

    // O id identifica o arquivo, e uma foto nova tem outro id
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.send(photo);
  } catch (error) {
    console.error('photo error:', error);
    setUnavailable(res);
    return res.end();
  }
}

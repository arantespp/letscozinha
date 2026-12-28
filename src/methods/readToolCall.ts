import type { NextApiRequest } from 'next';
import { getUrl } from './getUrl';
import {
  TOOL_ASSERTION_HEADER,
  verifyToolAssertion,
} from './verifyToolAssertion';

/**
 * Corpo de uma chamada feita por uma ferramenta do nosso projeto no naturali;
 * null quando a chamada não veio de lá. A rota precisa de `bodyParser: false`,
 * porque a assinatura cobre os bytes exatos do corpo.
 */
export const readToolCall = async <T>(
  req: NextApiRequest,
  path: string
): Promise<T | null> => {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const rawBody = Buffer.concat(chunks);

  const isFromNaturali = await verifyToolAssertion({
    assertion: String(req.headers[TOOL_ASSERTION_HEADER] ?? ''),
    rawBody,
    url: getUrl(path),
    projectId: process.env.NATURALI_PROJECT_ID,
  });

  return isFromNaturali ? (JSON.parse(rawBody.toString()) as T) : null;
};

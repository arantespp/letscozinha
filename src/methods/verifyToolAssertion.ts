import { createHash } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

/**
 * Cabeçalho com que o naturali assina as chamadas das ferramentas do projeto.
 *
 * https://naturali.ai/docs/modules/tools#verifying-a-tool-assertion
 */
export const TOOL_ASSERTION_HEADER = 'x-naturali-tool-assertion';

const naturaliKeys = createRemoteJWKSet(
  new URL('https://api.naturali.ai/.well-known/tool-assertion-jwks.json')
);

/** Se a chamada veio, com este corpo, de uma ferramenta do nosso projeto. */
export const verifyToolAssertion = async (args: {
  assertion: string;
  rawBody: Buffer;
  /** Endereço chamado, igual ao `url` da ferramenta */
  url: string;
  projectId: string | undefined;
  keys?: JWTVerifyGetKey;
}): Promise<boolean> => {
  const { assertion, rawBody, url, projectId, keys = naturaliKeys } = args;
  if (!projectId) return false;

  try {
    const { payload } = await jwtVerify(assertion, keys, {
      issuer: 'https://engine.naturali.ai',
      audience: url,
      algorithms: ['EdDSA'],
      requiredClaims: ['exp'],
    });

    return (
      payload.project_id === projectId &&
      payload.body_sha256 ===
        createHash('sha256').update(rawBody).digest('base64url')
    );
  } catch {
    return false;
  }
};

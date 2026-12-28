import { createHash } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { getUrl } from './getUrl';

const AUDIENCE = 'ebook-pdf';

/** Segredo próprio destes links, tirado da chave que só o servidor tem. */
const getSecret = () => {
  const key = process.env.NATURALI_API_KEY;
  if (!key) throw new Error('Falta NATURALI_API_KEY');

  return createHash('sha256').update(`${AUDIENCE}:${key}`).digest();
};

/** Endereço que baixa o PDF de um e-book por 24 horas. */
export const getEbookLink = async (slug: string): Promise<string> => {
  const token = await new SignJWT()
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(slug)
    .setAudience(AUDIENCE)
    .setExpirationTime('24h')
    .sign(getSecret());

  return getUrl(
    `/api/ebooks/${encodeURIComponent(slug)}/download?token=${token}`
  );
};

/** Se o token é de um link nosso, deste e-book e ainda no prazo. */
export const verifyEbookToken = async (args: {
  token: string;
  slug: string;
}): Promise<boolean> => {
  try {
    await jwtVerify(args.token, getSecret(), {
      algorithms: ['HS256'],
      audience: AUDIENCE,
      subject: args.slug,
      requiredClaims: ['exp'],
    });
    return true;
  } catch {
    return false;
  }
};

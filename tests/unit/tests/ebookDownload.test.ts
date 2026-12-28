/** @jest-environment node */
import { SignJWT } from 'jose';
import type { NextApiRequest, NextApiResponse } from 'next';
import { getEbookLink, verifyEbookToken } from '../../../src/methods/ebookLink';
import download from '../../../src/pages/api/ebooks/[slug]/download';
import createLink from '../../../src/pages/api/ebooks/link';
import { verifyToolAssertion } from '../../../src/methods/verifyToolAssertion';

const mockGetEbook = jest.fn();

jest.mock('src/cms/ebooks', () => ({
  getEbook: (args: unknown) => mockGetEbook(args),
}));
jest.mock('src/cms/naturali', () => ({
  getEbookPdf: async (partes: string[]) => Buffer.from(partes.join('')),
}));
jest.mock('src/methods/verifyToolAssertion', () => ({
  TOOL_ASSERTION_HEADER: 'x-naturali-tool-assertion',
  verifyToolAssertion: jest.fn(),
}));

const createResponse = () => {
  const res = {
    statusCode: 200,
    headers: {} as Record<string, string>,
    body: undefined as unknown,
    status: (code: number) => ((res.statusCode = code), res),
    setHeader: (name: string, value: string) => {
      res.headers[name] = value;
    },
    send: (body: unknown) => ((res.body = body), res),
    json: (body: unknown) => ((res.body = body), res),
  };
  return res;
};

const get = async (query: Record<string, unknown>) => {
  const res = createResponse();
  await download(
    { query } as unknown as NextApiRequest,
    res as unknown as NextApiResponse
  );
  return res;
};

const getToken = async (slug: string) =>
  new URL(await getEbookLink(slug)).searchParams.get('token')!;

beforeEach(() => {
  process.env.NATURALI_API_KEY = 'chave';
  mockGetEbook.mockReset().mockResolvedValue({
    pdf: { url: '', partes: ['a', 'b'] },
  });
});

describe('download do e-book', () => {
  test('entrega o PDF a quem tem o link, sem deixar cópia em cache público', async () => {
    const res = await get({ slug: 'natal', token: await getToken('natal') });

    expect(res.statusCode).toBe(200);
    expect(String(res.body)).toBe('ab');
    expect(res.headers['Cache-Control']).toBe('private, no-store');
  });

  test('sem um link válido para o e-book, recusa sem ler o PDF', async () => {
    const tokens = [undefined, '', 'x', ['a', 'b'], await getToken('inverno')];

    for (const token of tokens) {
      expect((await get({ slug: 'natal', token })).statusCode).toBe(403);
    }
    expect(mockGetEbook).not.toHaveBeenCalled();
  });

  test('o link vence, e não vale com outra chave', async () => {
    const token = await getToken('natal');
    expect(await verifyEbookToken({ token, slug: 'natal' })).toBe(true);

    jest.useFakeTimers({ now: Date.now() + 25 * 60 * 60 * 1000 });
    expect(await verifyEbookToken({ token, slug: 'natal' })).toBe(false);
    jest.useRealTimers();

    process.env.NATURALI_API_KEY = 'outra';
    expect(await verifyEbookToken({ token, slug: 'natal' })).toBe(false);
  });

  test('sem a chave no ambiente, nenhum link vale', async () => {
    const token = await new SignJWT({ sub: 'natal' })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode('undefined'));
    delete process.env.NATURALI_API_KEY;

    expect(await verifyEbookToken({ token, slug: 'natal' })).toBe(false);
    await expect(getEbookLink('natal')).rejects.toThrow('NATURALI_API_KEY');
  });
});

describe('link do e-book', () => {
  const post = async (body: unknown, method = 'POST') => {
    const res = createResponse();
    await createLink(
      {
        method,
        headers: {},
        async *[Symbol.asyncIterator]() {
          yield Buffer.from(JSON.stringify(body));
        },
      } as unknown as NextApiRequest,
      res as unknown as NextApiResponse
    );
    return res;
  };

  test('só o naturali cria links', async () => {
    jest.mocked(verifyToolAssertion).mockResolvedValue(false);
    expect((await post({ slug: 'natal' })).statusCode).toBe(401);
    expect((await post({ slug: 'natal' }, 'GET')).statusCode).toBe(405);
  });

  test('o link criado abre o PDF', async () => {
    jest.mocked(verifyToolAssertion).mockResolvedValue(true);
    const { link } = (await post({ slug: 'natal' })).body as { link: string };
    const url = new URL(link);

    expect(url.origin + url.pathname).toBe(
      'https://www.letscozinha.com.br/api/ebooks/natal/download'
    );
    const token = url.searchParams.get('token');
    expect((await get({ slug: 'natal', token })).statusCode).toBe(200);
    expect((await post({})).statusCode).toBe(400);
  });
});

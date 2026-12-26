import { getMostVisitedRecipeSlugs } from '../../../src/methods/getMostVisitedRecipeSlugs';

const fetchMock = jest.fn();

beforeEach(() => {
  global.fetch = fetchMock;
  process.env.VERCEL_ANALYTICS_TOKEN = 'chave';
});
afterEach(() => {
  fetchMock.mockReset();
  jest.restoreAllMocks();
  delete process.env.VERCEL_ANALYTICS_TOKEN;
});

test('slugs das mais visitadas às menos, sem a linha do excedente', async () => {
  fetchMock.mockResolvedValue({
    ok: true,
    json: async () => ({
      data: [
        { requestPath: '/receitas/pudim', pageviews: 2 },
        { requestPath: 'Others', pageviews: 50 },
        { requestPath: '/receitas/boconote', pageviews: 9 },
      ],
    }),
  });

  expect(await getMostVisitedRecipeSlugs()).toEqual(['boconote', 'pudim']);
  const [url, { headers }] = fetchMock.mock.calls[0];
  expect(new URL(url).searchParams.get('filter')).toBe(
    "route eq '/receitas/[slug]'"
  );
  expect(headers.Authorization).toBe('Bearer chave');
});

test('sem a chave nem consulta a Vercel', async () => {
  delete process.env.VERCEL_ANALYTICS_TOKEN;
  expect(await getMostVisitedRecipeSlugs()).toEqual([]);
  expect(fetchMock).not.toHaveBeenCalled();
});

test('em falha responde vazio', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  fetchMock.mockResolvedValueOnce({ ok: false, status: 403 });
  expect(await getMostVisitedRecipeSlugs()).toEqual([]);
  fetchMock.mockRejectedValueOnce(new Error('rede'));
  expect(await getMostVisitedRecipeSlugs()).toEqual([]);
});

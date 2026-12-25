import { cmsFetch } from 'src/cms/config';

const fetchMock = jest.fn();

const respond = (body: unknown, ok = true) => {
  return { ok, status: ok ? 200 : 500, json: async () => body };
};

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock;
  delete process.env.NEXT_PHASE;
});

afterEach(() => {
  jest.useRealTimers();
  delete process.env.NEXT_PHASE;
});

test('simultaneous calls to the same URL share one request', async () => {
  fetchMock.mockResolvedValue(respond({ data: 1 }));

  const results = await Promise.all([
    cmsFetch('http://cms/shared'),
    cmsFetch('http://cms/shared'),
  ]);

  expect(results).toEqual([{ data: 1 }, { data: 1 }]);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('outside the build, a later call reads the CMS again', async () => {
  fetchMock.mockResolvedValue(respond({ data: 1 }));

  await cmsFetch('http://cms/runtime');
  await cmsFetch('http://cms/runtime');

  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test('during the build, a later call reuses the response', async () => {
  process.env.NEXT_PHASE = 'phase-production-build';
  fetchMock.mockResolvedValue(respond({ data: 1 }));

  await cmsFetch('http://cms/build');
  await cmsFetch('http://cms/build');

  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('a failure is not reused', async () => {
  process.env.NEXT_PHASE = 'phase-production-build';
  jest.useFakeTimers();
  fetchMock.mockResolvedValue(respond(null, false));

  const failed = expect(cmsFetch('http://cms/failure')).rejects.toThrow('500');
  await jest.advanceTimersByTimeAsync(10_000);
  await failed;

  fetchMock.mockResolvedValue(respond({ data: 2 }));

  await expect(cmsFetch('http://cms/failure')).resolves.toEqual({ data: 2 });
});

import cmsAdmin from '../../../cms-admin';
import type { Context, Doc, Metadata, PhotoFile } from '../../../cms-admin/api';
import { decodeBase64, getJpegSize } from '../../../cms-admin/jpeg';
import { getTextProblems, toSlug } from '../../../cms-admin/validation';
import { parseUploadHash } from '../../../src/methods/photoUpload';

const TEXT =
  '## Ingredientes\n\n- 2 ovos\n\n## Modo de preparo\n\nBata os ovos.';

/** JPEG mínimo: SOI e um SOF0 de 800x600 */
const JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, 0x02, 0x58, 0x03, 0x20, 3, 0, 0,
]).toString('base64');

const ok = async <T>(data: T) => ({ data });

/** O naturali em memória, com páginas de um item para exercitar os cursores. */
const createProject = () => {
  const doc = (path: string, title: string, metadata: Metadata): Doc => ({
    id: path,
    path,
    title,
    version: 1,
    content: TEXT,
    metadata,
  });
  const docs: Doc[] = [
    doc('/categorias/ovos.md', 'Ovos', { slug: 'ovos' }),
    doc('/categorias/doces.md', 'Doces', { slug: 'doces' }),
    doc('/ebooks/bolachinhas.md', 'Bolachinhas', { slug: 'bolachinhas' }),
    doc('/receitas/pudim.md', 'Pudim', {
      slug: 'pudim',
      strapi_id: 'abc',
      criado_em: '2024-01-01T00:00:00.000Z',
      descricao: 'Pudim de leite.',
      meta_descricao: 'Pudim.',
      categorias: ['doces'],
      imagens: [{ url: 'https://cdn.lets.rocks/pudim.jpg' }],
    }),
  ];
  const files: PhotoFile[] = [];

  const page = <T extends { path: string }>(
    items: T[],
    query: { path_prefix: string; cursor?: string }
  ) => {
    const found = items.filter(({ path }) =>
      path.startsWith(`${query.path_prefix}/`)
    );
    const index = Number(query.cursor ?? 0);
    return ok({
      data: found.slice(index, index + 1),
      next_cursor: index + 1 < found.length ? String(index + 1) : null,
    });
  };

  /** O que cada consulta à Vercel recebeu, e a resposta que ela dá */
  const queries: Record<string, unknown>[] = [];
  const vercel = {
    answer: (_input: Record<string, any>): unknown => ({}),
  };

  const context: Context = {
    project_id: 'proj_1',
    naturali: {
      tools: {
        callTool: async ({ body }) => {
          queries.push(body.input);
          const data = vercel.answer(body.input);
          return data
            ? { data: { version: 1, data } }
            : { error: { error: { code: 'TOOL_HTTP_ERROR', message: '403' } } };
        },
      },
      documents: {
        listDocuments: ({ query }) => page(docs, query),
        getDocument: ({ path }) =>
          ok(structuredClone(docs.find(({ id }) => id === path.document_id)!)),
        createDocument: ({ body }) => {
          const created = { ...body, id: body.path, version: 1 };
          docs.push(created);
          return ok(created);
        },
        updateDocument: async ({ path, body }) => {
          const current = docs.find(({ id }) => id === path.document_id)!;
          if (current.version !== body.expected_version) {
            return { error: { error: { code: 'VERSION_CONFLICT' } } };
          }
          Object.assign(current, body, { version: current.version + 1 });
          return ok(current);
        },
      },
      files: {
        listFiles: ({ query }) => page(files, query),
        downloadFileBase64: () => ok({ content: JPEG }),
        createPresignedUrl: ({ body }) => {
          files.push({
            id: `file_${files.length + 1}`,
            path: `${body.prefix}/${body.filename}`,
            created_at: '',
          });
          return ok({ upload_url: `https://x/upload/token${files.length}` });
        },
      },
    },
  };

  return {
    docs,
    context,
    queries,
    vercel,
    call: async (acao: string, input = {}) => {
      const result: any = await cmsAdmin({ acao, ...input }, context);
      if (result.erro) throw new Error(result.erro);
      return result;
    },
  };
};

const complete = {
  nome: 'Omelete de Queijo',
  receita: TEXT,
  descricao: 'Omelete rápida.',
  meta_descricao: 'Como fazer omelete.',
  categorias: ['ovos'],
};

describe('MCP de admin', () => {
  test('do rascunho à publicação', async () => {
    const { call, docs } = createProject();

    const created = await call('criar-receita', complete);
    expect(created).toMatchObject({
      slug: 'omelete-de-queijo',
      situacao: 'rascunho',
      receita: TEXT,
    });
    expect(created.falta_para_publicar).toHaveLength(1);
    await expect(
      call('publicar-receita', { slug: created.slug })
    ).rejects.toThrow('foto');

    const { link } = await call('preparar-envio-de-fotos', {
      slug: created.slug,
      quantidade: 2,
    });
    expect(parseUploadHash(new URL(link).hash)).toEqual({
      projectId: 'proj_1',
      tokens: ['token1', 'token2'],
    });

    const withPhotos = await call('adicionar-fotos', { slug: created.slug });
    expect(withPhotos.fotos).toEqual([
      { url: 'https://www.letscozinha.com.br/fotos/file_1.jpg', alt: '' },
      { url: 'https://www.letscozinha.com.br/fotos/file_2.jpg', alt: '' },
    ]);

    const published = await call('publicar-receita', { slug: created.slug });
    expect(published.situacao).toBe('publicada');

    const doc = docs.at(-1)!;
    expect(doc.content).toBe(
      `# Omelete de Queijo\n\nOmelete rápida.\n\nCategorias: Ovos\n\n<!-- corpo -->\n\n${TEXT}`
    );
    expect(doc.metadata.imagens![0]).toMatchObject({ width: 800, height: 600 });
  });

  test('uma foto retirada não volta com as novas', async () => {
    const { call } = createProject();
    const slug = 'pudim';
    await call('preparar-envio-de-fotos', { slug, quantidade: 2 });
    const { fotos } = await call('adicionar-fotos', { slug });
    await call('atualizar-receita', { slug, fotos: [fotos[1]] });

    await expect(call('adicionar-fotos', { slug })).rejects.toThrow(
      'Nenhuma foto nova'
    );
  });

  test('atualiza só o que foi enviado e preserva o resto', async () => {
    const { call, docs } = createProject();
    await call('atualizar-receita', { slug: 'pudim', keywords: 'pudim' });

    const doc = docs.find(({ title }) => title === 'Pudim')!;
    expect(doc.metadata).toMatchObject({
      strapi_id: 'abc',
      descricao: 'Pudim de leite.',
      keywords: 'pudim',
    });
    expect(doc.content).toContain(TEXT);
  });

  test('receita no ar não perde o que é exigido para publicar', async () => {
    const { call, docs } = createProject();
    await expect(
      call('atualizar-receita', { slug: 'pudim', fotos: [] })
    ).rejects.toThrow('foto');
    expect(docs.at(-1)!.version).toBe(1);
  });

  test('guarda tempos e rendimento fora do texto', async () => {
    const { call, docs } = createProject();
    const times = {
      tempo_preparo_min: 20,
      tempo_cozimento_min: 0,
      rendimento: '6 porções',
    };
    expect(
      await call('atualizar-receita', { slug: 'pudim', ...times })
    ).toMatchObject(times);
    expect(docs.at(-1)!.metadata).toMatchObject(times);
    expect(docs.at(-1)!.content).not.toContain('6 porções');

    expect(
      await call('criar-receita', { ...complete, ...times })
    ).toMatchObject(times);
  });

  test('a validação sai da lista de pendentes e cai quando a receita muda', async () => {
    const { call, docs } = createProject();
    const slug = 'pudim';
    const pending = () => call('listar-receitas', { validada: false });
    const doc = docs.at(-1)!;

    expect(await pending()).toMatchObject({ total: 1 });
    const { conferir } = await call('ler-receita', { slug });
    expect(conferir.join()).toMatch(/preparo.*cozimento.*rendimento/i);

    const validated = await call('validar-receita', { slug });
    expect(validated).toMatchObject({ validada: true });
    expect(validated).not.toHaveProperty('conferir');
    // A página mostra essa data, e o conteúdo não mudou
    expect(doc.metadata.atualizado_em).toBeUndefined();
    expect(await pending()).toMatchObject({ total: 0 });
    expect(await call('listar-receitas', { validada: true })).toMatchObject({
      total: 1,
    });

    const same = { slug, receita: `${TEXT}\n`, keywords: 'pudim' };
    expect(await call('atualizar-receita', same)).toMatchObject({
      validada: true,
    });
    expect(
      await call('atualizar-receita', { slug, tempo_preparo_min: 10 })
    ).toMatchObject({ validada: false });

    await call('validar-receita', { slug });
    expect(
      await call('validar-receita', { slug, validada: false })
    ).toMatchObject({ validada: false });
  });

  test('entrega as pendentes por urgência, com as sugestões', async () => {
    const { call, docs } = createProject();
    const pudim = docs.at(-1)!;
    const add = (slug: string, metadata: Partial<Metadata>, content = TEXT) =>
      docs.push({
        ...structuredClone(pudim),
        id: slug,
        path: `/receitas/${slug}.md`,
        title: slug,
        content,
        metadata: { ...structuredClone(pudim.metadata), slug, ...metadata },
      });
    add('forno', { sugestoes: { tempo_cozimento: '40 min de forno' } });
    add(
      'lista',
      { sugestoes: { ingredientes: '- ovos (?)', rendimento: '8 fatias' } },
      '## Modo de preparo\n\nBata os ovos.'
    );
    add('aveia', { sugestoes: { alerta: 'Leva aveia.' } });
    const next = (input = {}) => call('proxima-receita-para-conferir', input);

    expect(await next()).toMatchObject({
      faltam: 4,
      validadas: 0,
      receita: { slug: 'aveia', sugestoes: { alerta: 'Leva aveia.' } },
    });
    expect(
      (await call('listar-receitas', { validada: false })).receitas[0]
    ).not.toHaveProperty('sugestoes');

    // O alerta continua depois de uma correção e some com a validação
    const fixed = await call('atualizar-receita', {
      slug: 'aveia',
      rendimento: '2 porções',
    });
    expect(fixed.sugestoes).toEqual({ alerta: 'Leva aveia.' });
    const validated = await call('validar-receita', { slug: 'aveia' });
    expect(validated).not.toHaveProperty('sugestoes');
    expect(docs.at(-1)!.metadata).not.toHaveProperty('sugestoes');

    expect(await next()).toMatchObject({
      faltam: 3,
      validadas: 1,
      receita: { slug: 'lista' },
    });
    // A sugestão aproveitada sai; a que falta fica
    const withList = await call('atualizar-receita', {
      slug: 'lista',
      receita: TEXT,
    });
    expect(withList.sugestoes).toEqual({ rendimento: '8 fatias' });

    expect(await next({ pular: ['lista', 'forno'] })).toMatchObject({
      faltam: 3,
      receita: { slug: 'pudim' },
    });
    expect(await next({ pular: ['lista', 'forno', 'pudim'] })).toEqual({
      faltam: 3,
      validadas: 1,
      receita: null,
    });
  });

  test('não valida receita com problema', async () => {
    const { call, docs } = createProject();
    docs.at(-1)!.content = 'Bata os ovos.';
    await expect(call('validar-receita', { slug: 'pudim' })).rejects.toThrow(
      'Ingredientes'
    );
    const { conferir } = await call('ler-receita', { slug: 'pudim' });
    expect(conferir.join()).toContain('Ingredientes');
  });

  test('despublicar e publicar de novo mantém a data da receita', async () => {
    const { call, docs } = createProject();
    await call('despublicar-receita', { slug: 'pudim' });
    expect(
      await call('listar-receitas', { situacao: 'rascunho' })
    ).toMatchObject({ total: 1 });
    await call('publicar-receita', { slug: 'pudim' });
    expect(docs.at(-1)!.metadata.criado_em).toBe('2024-01-01T00:00:00.000Z');
  });

  test('recusa repetidos e referências que não existem', async () => {
    const { call } = createProject();
    const create = (input: object) =>
      call('criar-receita', { ...complete, ...input });

    await expect(create({ nome: 'PUDIM!' })).rejects.toThrow('Já existe');
    await expect(create({ categorias: ['x'] })).rejects.toThrow('categoria');
    await expect(create({ mostrar_ebook: 'x' })).rejects.toThrow('e-book');
    await expect(call('ler-receita', { slug: 'x' })).rejects.toThrow('x');
    await expect(call('constructor')).rejects.toThrow('Ação desconhecida');
  });

  test('uma edição simultânea não é sobrescrita', async () => {
    const { call, docs, context } = createProject();
    const { getDocument } = context.naturali.documents;
    context.naturali.documents.getDocument = async (args) => {
      const result = await getDocument(args);
      docs.at(-1)!.version += 1;
      return result;
    };
    await expect(
      call('atualizar-receita', { slug: 'pudim', keywords: 'x' })
    ).rejects.toThrow('mudou enquanto');
  });
});

describe('desempenho do site', () => {
  const consulta_id = 'tool_vercel';

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2027-03-31T12:20:00Z') });
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  test('compara com o período anterior', async () => {
    const { call, queries, vercel } = createProject();
    const currentStart = '2027-03-01T12:00:00.000Z';
    vercel.answer = ({ conjunto, since, by }) => {
      const isCurrent = since === currentStart;
      if (by !== 'environment') {
        return by === 'referrerHostname'
          ? [
              { referrerHostname: null, pageviews: 40, visitors: 30 },
              { referrerHostname: 'google.com', pageviews: 80, visitors: 60 },
              { referrerHostname: 'Others', pageviews: 5, visitors: 5 },
            ]
          : [{ deviceType: 'mobile', pageviews: 90, visitors: 70 }];
      }
      return conjunto === 'visits'
        ? [{ pageviews: isCurrent ? 150 : 100, visitors: 50 }]
        : isCurrent
          ? [{ count: 3, visitors: 1 }]
          : [];
    };

    const result = await call('ver-desempenho', { consulta_id });
    expect(result).toMatchObject({
      visitas: { total: 150, periodo_anterior: 100, variacao: '50%' },
      visitantes: { variacao: '0%' },
      cliques_em_ebooks: { total: 3, periodo_anterior: 0 },
      origens: [
        { site: 'google.com', visitas: 80 },
        { site: 'direto ou desconhecido', visitas: 40 },
      ],
    });
    // O período anterior termina onde o atual começa
    expect(queries.map(({ until }) => until)).toContain(
      '2027-03-01T11:59:59.999Z'
    );
    expect(result).not.toHaveProperty('aviso');
    expect(result.cliques_em_ebooks).not.toHaveProperty('variacao');
    expect(queries.map(({ filter }) => filter)).toContain(
      "eventName eq 'clique_comprar'"
    );
  });

  test('não compara com dias em que o site não media', async () => {
    jest.setSystemTime(new Date('2027-01-05T02:00:00Z'));
    // O naturali não tem os formatos de data de pt-BR
    jest
      .spyOn(Date.prototype, 'toLocaleDateString')
      .mockReturnValue('1/4/2027');
    const { call, queries, vercel } = createProject();
    vercel.answer = ({ by }) =>
      by === 'environment' ? [{ pageviews: 1, visitors: 1, count: 1 }] : [];

    const result = await call('ver-desempenho', { consulta_id });
    expect(result.aviso).toContain('26/12/2026');
    expect(result.periodo).toEqual({ de: '26/12/2026', ate: '04/01/2027' });
    expect(result.visitas).toEqual({ total: 1 });
    expect(new Set(queries.map(({ since }) => since))).toEqual(
      new Set(['2026-12-26T03:00:00.000Z'])
    );
  });

  test('receitas mais vistas, com cliques e o que falta', async () => {
    const { call, vercel } = createProject();
    let clicks = [{ eventData: '/receitas/pudim', count: 7 }];
    vercel.answer = ({ conjunto }) =>
      conjunto === 'visits'
        ? [
            { requestPath: '/receitas/apagada', pageviews: 99 },
            { requestPath: '/receitas/pudim', pageviews: 20 },
          ]
        : clicks;

    const { receitas } = await call('receitas-mais-vistas', { consulta_id });
    expect(receitas).toHaveLength(1);
    expect(receitas[0]).toMatchObject({
      nome: 'Pudim',
      visitas: 20,
      cliques_em_ebooks: 7,
    });
    expect(receitas[0].falta_completar).toContain('Sem tempo de preparo.');

    clicks = [{ eventData: 'Others', count: 7 }];
    const partial = await call('receitas-mais-vistas', { consulta_id });
    expect(partial.receitas[0]).not.toHaveProperty('cliques_em_ebooks');
  });

  test('do clique no e-book ao clique em comprar', async () => {
    const { call, queries, vercel } = createProject();
    vercel.answer = ({ conjunto, by, filter }) => {
      if (conjunto === 'visits')
        return [{ requestPath: '/ebooks/bolachinhas', pageviews: 12 }];
      if (by === 'eventData/pagina')
        return [{ eventData: '/receitas/pudim', count: 9 }];
      if (by === 'eventData/posicao')
        return [{ eventData: 'receita', count: 9 }];
      return [
        { eventData: 'bolachinhas', count: filter.includes('comprar') ? 2 : 9 },
      ];
    };

    const result = await call('desempenho-dos-ebooks', {
      consulta_id,
      slug: 'bolachinhas',
    });
    expect(result).toMatchObject({
      ebooks: [{ slug: 'bolachinhas', cliques: 9, visitas_na_pagina: 12 }],
      paginas_de_origem: [{ pagina: '/receitas/pudim', cliques: 9 }],
      posicoes: [{ posicao: 'receita', cliques: 9 }],
    });
    expect(result.ebooks[0].cliques_em_comprar).toBe(2);
    expect(queries[0].filter).toBe(
      "eventName eq 'clique_ebook' and eventData/ebook eq 'bolachinhas'"
    );
    await expect(
      call('desempenho-dos-ebooks', { consulta_id, slug: "x' or 1 eq 1" })
    ).rejects.toThrow('Não existe e-book');
  });

  test('explica quando a Vercel recusa a consulta', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    const { call, vercel } = createProject();
    vercel.answer = () => null;
    await expect(call('ver-desempenho', { consulta_id })).rejects.toThrow(
      'chave de acesso'
    );
    log.mockRestore();
  });
});

describe('getTextProblems', () => {
  test('recusa quantidade que ainda é uma pergunta', async () => {
    const [problem] = await getTextProblems(TEXT.replace('2 ovos', 'ovos (?)'));
    expect(problem).toContain('(?)');
  });

  test.each([
    [TEXT, 0],
    ['Bata os ovos.', 2],
    [`${TEXT}\n\n{process.env.X}`, 1],
    [`${TEXT}\n\n<script>`, 1],
    [`${TEXT}\n\nexport const a = 1`, 1],
    ['## Ingredientes\n\n2 ovos\n\n## Modo de preparo\n\nBata.', 1],
    ['## Ingredientes\n\n- 2 ovos\n\n## Modo de preparo', 1],
    [
      '## Ingredientes\n\n- 2 ovos\n\n## Modo de preparo\n\n## Massa\n\nBata.',
      1,
    ],
    [
      '## Ingredientes\n\n### Massa\n\n- 2 ovos\n\n## Modo de preparo\n\n### Massa\n\nBata.',
      0,
    ],
  ])('%j', async (text, problems) => {
    expect(await getTextProblems(text)).toHaveLength(problems);
  });
});

test('toSlug', () => {
  expect(toSlug(' Pão de Açúcar (fácil)! ')).toBe('pao-de-acucar-facil');
});

test('decodeBase64 e getJpegSize', () => {
  expect(getJpegSize(decodeBase64(JPEG))).toEqual({ width: 800, height: 600 });
  expect(getJpegSize(decodeBase64('aGVsbG8='))).toBeNull();
});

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

  const context: Context = {
    project_id: 'proj_1',
    naturali: {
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

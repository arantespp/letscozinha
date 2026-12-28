import cmsAdmin from '../../../cms-admin';
import type { Context, Doc, Metadata } from '../../../cms-admin/api';
import {
  getChapterPhotos,
  getCoverMosaic,
  getFinalPhotos,
  getUsedPhotos,
} from '../../../cms-admin/ebook-pdf/src/mosaics';
import type { EbookInput } from '../../../cms-admin/ebook-pdf/src/types';
import { BODY_MARKER } from '../../../src/cms/naturaliDocument';

const ok = async <T>(data: T) => ({ data });

const createProject = () => {
  const doc = (path: string, title: string, metadata: Metadata): Doc => ({
    id: path,
    path,
    title,
    version: 3,
    content: `# ${title}\n\n${BODY_MARKER}\n\nTexto de ${title}`,
    metadata,
  });
  const docs = [
    doc('/paginas/lets.md', 'Letícia', {
      slug: 'lets',
      ebook_sobre_mim: 'Olá!',
      ebook_foto: 'https://cdn.lets.rocks/assets/lets.jpg',
    }),
    doc('/ebooks/natal.md', 'Natal', {
      slug: 'natal',
      versao: 4,
      preco: 19.9,
      pdf: 'https://cdn.lets.rocks/assets/antigo.pdf',
      secoes: [{ tipo: 'receita', receita: 'pudim', cor_da_capa: true }],
    }),
    doc('/ebooks/inverno.md', 'Inverno', {
      slug: 'inverno',
      meta_descricao: 'Para o frio.',
      imagem: { url: 'https://cdn.lets.rocks/assets/inverno.jpg' },
    }),
    doc('/receitas/pudim.md', 'Pudim', {
      slug: 'pudim',
      imagens: [{ url: 'https://cdn.lets.rocks/assets/pudim.jpg' }],
    }),
    { ...doc('/receitas/vazia.md', 'Vazia', { slug: 'vazia' }), content: '' },
  ];

  const calls: { tool_id: string; input: any }[] = [];
  let fails = false;
  let linkFails = false;
  const context = {
    project_id: 'proj_1',
    naturali: {
      tools: {
        callTool: async ({ path, body }: any) => {
          calls.push({ tool_id: path.tool_id, input: body.input });
          if (path.tool_id === 'tool_link') {
            return linkFails
              ? { error: { error: { code: 'HTTP_ERROR' } } }
              : { data: { link: `https://site/${body.input.slug}` } };
          }
          return fails
            ? { error: { error: { code: 'FUNCTION_FAILED' } } }
            : {
                data: {
                  partes: ['file_1', 'file_2'],
                  bytes: 1_640_000,
                  indice: [{ titulo: 'Pudim', pagina: 6 }],
                },
              };
        },
      },
      documents: {
        listDocuments: ({ query }: any) =>
          ok({
            data: docs
              .filter(({ path }) => path.startsWith(`${query.path_prefix}/`))
              .map((item) => ({ ...item, content: undefined })),
            next_cursor: null,
          }),
        getDocument: ({ path }: any) =>
          ok(structuredClone(docs.find(({ id }) => id === path.document_id)!)),
        updateDocument: ({ path, body }: any) =>
          ok(
            Object.assign(
              docs.find(({ id }) => id === path.document_id)!,
              body
            )
          ),
      },
    },
  } as unknown as Context;

  return {
    calls,
    fail: () => (fails = true),
    failLink: () => (linkFails = true),
    ebook: docs[1],
    getLink: (slug = 'natal'): Promise<any> =>
      cmsAdmin({ acao: 'baixar-ebook', slug, link_id: 'tool_link' }, context),
    list: (): Promise<any> => cmsAdmin({ acao: 'listar-ebooks' }, context),
    generate: (input = {}): Promise<any> =>
      cmsAdmin(
        {
          acao: 'gerar-ebook',
          slug: 'natal',
          pdf_id: 'tool_pdf',
          baixar_foto_id: 'tool_foto',
          link_id: 'tool_link',
          ...input,
        },
        context
      ),
  };
};

describe('gerar-ebook', () => {
  test('desenha com o que está gravado e passa a servir a versão nova', async () => {
    const { generate, calls, ebook } = createProject();
    const content = ebook.content;

    expect(await generate()).toEqual({
      titulo: 'Natal',
      slug: 'natal',
      versao: 5,
      link: 'https://site/natal',
      tamanho_mb: 1.6,
      indice: [{ titulo: 'Pudim', pagina: 6 }],
    });
    expect(calls).toHaveLength(2);
    expect(calls[0].tool_id).toBe('tool_pdf');
    expect(calls[0].input).toMatchObject({
      pasta: '/pdfs/natal',
      baixar_foto_id: 'tool_foto',
      ebook: {
        titulo: 'Natal',
        autora: { nome: 'Letícia', sobre_mim: 'Olá!' },
        secoes: [
          {
            tipo: 'receita',
            nome: 'Pudim',
            receita: 'Texto de Pudim',
            fotos: ['https://cdn.lets.rocks/assets/pudim.jpg'],
            cor_da_capa: true,
          },
        ],
      },
    });
    expect(ebook.content).toBe(content);
    expect(ebook.metadata).toMatchObject({
      versao: 5,
      preco: 19.9,
      pdf_partes: ['file_1', 'file_2'],
    });
  });

  test('grava as seções e os recomendados que recebe', async () => {
    const { generate, calls, ebook } = createProject();
    const secoes = [
      { tipo: 'texto', titulo: 'Sobre', texto: 'Oi.' },
      { tipo: 'capitulo', titulo: 'Doces' },
      { tipo: 'receita', receita: 'pudim', bonus: true },
    ];

    await generate({ secoes, ebooks_recomendados: ['inverno'] });

    expect(ebook.metadata).toMatchObject({
      secoes,
      ebooks_recomendados: ['inverno'],
    });
    expect(calls[0].input.ebook.recomendados).toEqual([
      {
        slug: 'inverno',
        descricao: 'Para o frio.',
        imagem: 'https://cdn.lets.rocks/assets/inverno.jpg',
      },
    ]);
  });

  test('listar-ebooks devolve o conteúdo no formato que gerar-ebook recebe', async () => {
    const { generate, list, ebook } = createProject();

    const [natal, inverno] = await list();
    expect(natal).toEqual({
      titulo: 'Natal',
      slug: 'natal',
      preco: 19.9,
      versao: 4,
      secoes: ebook.metadata.secoes,
      ebooks_recomendados: [],
    });
    expect(inverno).toMatchObject({ slug: 'inverno', secoes: [] });

    await generate({ secoes: natal.secoes });
    expect((await list())[0]).toMatchObject({
      versao: 5,
      secoes: natal.secoes,
    });
  });

  test.each([
    [{ slug: 'outro' }, 'e-book com o slug "outro"'],
    [{ slug: 'inverno' }, 'não tem receitas'],
    [{ secoes: [{ tipo: 'receita', receita: 'x' }] }, 'receita com o slug "x"'],
    [{ secoes: [{ tipo: 'receita', receita: 'vazia' }] }, 'sem texto'],
    [
      { secoes: [{ tipo: 'receita', receita: 'pudim' }, { tipo: 'capitulo' }] },
      'precisa de titulo',
    ],
    [{ ebooks_recomendados: ['x'] }, 'e-book com o slug "x"'],
  ])('recusa %j sem desenhar', async (input, message) => {
    const { generate, calls } = createProject();

    expect((await generate(input)).erro).toContain(message);
    expect(calls).toHaveLength(0);
  });

  test('sem o link, a versão nova vale e a resposta diz como baixar', async () => {
    const { generate, failLink, getLink, ebook } = createProject();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    failLink();

    expect((await generate()).link).toContain('baixar-ebook');
    expect(ebook.metadata.versao).toBe(5);
    expect((await getLink()).erro).toContain('não criou o link');
  });

  test('baixar-ebook dá o link da versão atual sem gerar outra', async () => {
    const { getLink, calls, ebook } = createProject();

    expect(await getLink()).toEqual({
      titulo: 'Natal',
      versao: 4,
      link: 'https://site/natal',
    });
    expect(calls).toHaveLength(1);
    expect(ebook.metadata.versao).toBe(4);
    expect((await getLink('outro')).erro).toContain('slug "outro"');
  });

  test('sem o PDF, o e-book continua na versão que tem', async () => {
    const { generate, fail, ebook } = createProject();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    fail();

    expect((await generate()).erro).toContain('continua como estava');
    expect(ebook.metadata.versao).toBe(4);
    expect(ebook.metadata.pdf_partes).toBeUndefined();
  });
});

describe('fotos do e-book', () => {
  const recipe = (nome: string, photos: number) => ({
    tipo: 'receita' as const,
    nome,
    receita: '',
    fotos: Array.from({ length: photos }, (_, index) => `${nome}${index + 1}`),
  });
  const build = (secoes: EbookInput['secoes'], rest = {}) => ({
    autora: { nome: 'L' },
    secoes,
    ...rest,
  });

  test('a capa alterna as receitas e deixa livre o meio da grade maior', () => {
    const ebook = build([recipe('a', 6), recipe('b', 6), recipe('c', 1)]);

    expect(getCoverMosaic(ebook)?.cells).toEqual([
      'a1',
      'b1',
      'c1',
      'a2',
      'b2',
      null,
      null,
      'a3',
      'b3',
      'a4',
      'b4',
      'a5',
    ]);
  });

  test.each([
    [9, 8],
    [7, 6],
    [5, 4],
    [3, 2],
    [1, 1],
  ])('com %i fotos, a capa usa %i', (count, used) => {
    const secoes = Array.from({ length: count }, (_, i) => recipe(`r${i}`, 1));

    expect(getCoverMosaic(build(secoes))?.cells).toHaveLength(used);
  });

  test('sem fotos, a capa fica lisa; com uma escolhida, é ela', () => {
    expect(getCoverMosaic(build([recipe('a', 0)]))).toBeNull();
    expect(
      getCoverMosaic(build([recipe('a', 3)], { capa: 'capa' }))?.cells
    ).toEqual(['capa']);
  });

  test('cada capítulo mostra só as receitas dele', () => {
    const doces = { tipo: 'capitulo' as const, titulo: 'Doces' };
    const salgados = { tipo: 'capitulo' as const, titulo: 'Salgados' };
    const ebook = build([
      recipe('a', 1),
      doces,
      recipe('b', 2),
      salgados,
      recipe('c', 1),
    ]);

    expect(getChapterPhotos(ebook, doces)).toEqual(['b1', 'b2']);
    expect(getFinalPhotos(ebook)).toEqual(['a1', 'b1', 'c1']);
  });

  test('baixa cada foto uma vez, e só as que alguma página usa', () => {
    const secoes = Array.from({ length: 12 }, (_, i) => recipe(`r${i}`, 5));
    const used = getUsedPhotos(
      build(secoes, {
        autora: { nome: 'L', foto: 'autora' },
        recomendados: [{ slug: 'x', descricao: '', imagem: 'outro' }],
      })
    );

    expect(used).toHaveLength(13);
    expect(used).not.toContain('autora');
  });
});

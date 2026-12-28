import {
  Refusal,
  list,
  listAll,
  unwrap,
  type Context,
  type Doc,
  type Metadata,
} from './api';
import { generateEbook, getEbookPdfLink, type EbookRequest } from './ebooks';
import { decodeBase64, getJpegSize } from './jpeg';
import {
  getEbooksPerformance,
  getOverview,
  getTopRecipes,
  type PerformanceInput,
} from './performance';
import {
  getOpenSuggestions,
  getPublishProblems,
  getTextProblems,
  getUrgency,
  getWarnings,
  toSlug,
} from './validation';
import {
  PHOTOS_DIR,
  buildRecipeContent,
  getDocumentBody,
} from '../src/cms/naturaliDocument';
import { BASE_URL } from '../src/constants';
import { MAX_PHOTO_BYTES, buildUploadHash } from '../src/methods/photoUpload';

type RecipeFields = {
  nome?: string;
  descricao?: string;
  receita?: string;
  categorias?: string[];
  meta_descricao?: string;
  keywords?: string;
  instagram_posts?: string[];
  /** Slug do e-book que contém a receita; vazio a torna aberta */
  mostrar_ebook?: string;
  tempo_preparo_min?: number;
  tempo_cozimento_min?: number;
  rendimento?: string;
  /** As fotos que ficam, na ordem; a primeira é a capa */
  fotos?: { url: string; alt?: string }[];
};

type Input = RecipeFields &
  PerformanceInput &
  EbookRequest & {
    acao: string;
    busca?: string;
    categoria?: string;
    situacao?: 'publicada' | 'rascunho';
    validada?: boolean;
    /** Slugs que a pessoa deixou para depois */
    pular?: string[];
    quantidade?: number;
  };

const findRecipe = async (context: Context, slug = ''): Promise<Doc> => {
  const { naturali, project_id } = context;
  const doc = (await list(context, '/receitas')).find(
    ({ metadata }) => metadata.slug === slug
  );
  if (!doc) {
    throw new Refusal(
      `Não existe receita com o slug "${slug}". Procure com listar-receitas.`
    );
  }

  return unwrap(
    naturali.documents.getDocument({
      path: { project_id, document_id: doc.id },
    })
  );
};

const summarize = ({ title, metadata }: Doc) => ({
  nome: title,
  slug: metadata.slug,
  situacao: metadata.rascunho ? 'rascunho' : 'publicada',
  validada: !!metadata.validada_em,
  categorias: metadata.categorias ?? [],
  fotos: metadata.imagens?.length ?? 0,
  atualizada_em: metadata.atualizado_em,
});

const describe = async (doc: Doc) => {
  const { metadata } = doc;
  const problems = await getPublishProblems(doc);
  const sugestoes = await getOpenSuggestions(doc);

  return {
    ...summarize(doc),
    descricao: metadata.descricao ?? '',
    meta_descricao: metadata.meta_descricao ?? '',
    keywords: metadata.keywords ?? '',
    receita: getDocumentBody(doc.content),
    instagram_posts: metadata.instagram_posts ?? [],
    mostrar_ebook: metadata.mostrar_ebook ?? '',
    tempo_preparo_min: metadata.tempo_preparo_min,
    tempo_cozimento_min: metadata.tempo_cozimento_min,
    rendimento: metadata.rendimento ?? '',
    fotos: (metadata.imagens ?? []).map(({ url, alt }) => ({
      url,
      alt: alt ?? '',
    })),
    ...(metadata.rascunho
      ? { falta_para_publicar: problems }
      : { endereco: `${BASE_URL}/receitas/${metadata.slug}` }),
    ...(metadata.validada_em
      ? {}
      : { conferir: [...problems, ...(await getWarnings(doc))] }),
    ...(sugestoes ? { sugestoes } : {}),
  };
};

const refuse = (problems: string[]) => {
  if (problems.length > 0) throw new Refusal(problems.join(' '));
};

/** Nomes das categorias, conferindo que todas existem. */
const getCategoryNames = async (context: Context, slugs: string[]) => {
  if (slugs.length === 0) return [];
  const categories = await list(context, '/categorias');

  return slugs.map((slug) => {
    const category = categories.find(({ metadata }) => metadata.slug === slug);
    if (!category) {
      throw new Refusal(
        `Não existe categoria com o slug "${slug}". Veja listar-categorias.`
      );
    }
    return category.title;
  });
};

const checkEbook = async (context: Context, slug?: string) => {
  if (!slug) return;
  const ebooks = await list(context, '/ebooks');
  if (!ebooks.some(({ metadata }) => metadata.slug === slug)) {
    throw new Refusal(
      `Não existe e-book com o slug "${slug}". Veja listar-ebooks.`
    );
  }
};

const pickMetadata = (input: RecipeFields): Partial<Metadata> =>
  Object.fromEntries(
    (
      [
        'descricao',
        'meta_descricao',
        'keywords',
        'categorias',
        'instagram_posts',
        'mostrar_ebook',
        'tempo_preparo_min',
        'tempo_cozimento_min',
        'rendimento',
      ] as const
    ).flatMap((key) => (input[key] === undefined ? [] : [[key, input[key]]]))
  );

/** Se a edição muda o que a pessoa conferiu ao validar. */
const changesRecipe = (doc: Doc, input: RecipeFields) => {
  const { metadata } = doc;

  return (
    (input.nome !== undefined && input.nome.trim() !== doc.title) ||
    (input.receita !== undefined &&
      input.receita.trim() !== getDocumentBody(doc.content)) ||
    (['tempo_preparo_min', 'tempo_cozimento_min', 'rendimento'] as const).some(
      (key) => input[key] !== undefined && input[key] !== metadata[key]
    ) ||
    (input.categorias !== undefined &&
      input.categorias.join() !== (metadata.categorias ?? []).join())
  );
};

/** Grava a receita refazendo o texto de busca, que repete campos dela. */
const save = async (
  context: Context,
  doc: Doc,
  changes: { nome?: string; receita?: string; metadata?: Partial<Metadata> }
) => {
  const { naturali, project_id } = context;
  const title = changes.nome ?? doc.title;
  const {
    mostrar_ebook,
    validada_em,
    sugestoes: _,
    ...rest
  } = {
    ...doc.metadata,
    atualizado_em: new Date().toISOString(),
    ...changes.metadata,
  };
  const receita = changes.receita ?? getDocumentBody(doc.content);
  // Quem confere já resolveu as sugestões; antes disso, saem as aproveitadas
  const sugestoes = validada_em
    ? undefined
    : await getOpenSuggestions({
        ...doc,
        content: receita,
        metadata: { ...doc.metadata, ...changes.metadata },
      });
  const metadata: Metadata = {
    ...rest,
    ...(mostrar_ebook ? { mostrar_ebook } : {}),
    ...(validada_em ? { validada_em } : {}),
    ...(sugestoes ? { sugestoes } : {}),
  };
  const content = buildRecipeContent({
    nome: title,
    descricao: metadata.descricao ?? '',
    categorias: await getCategoryNames(context, metadata.categorias ?? []),
    receita,
  });

  const saved = await unwrap(
    naturali.documents.updateDocument({
      path: { project_id, document_id: doc.id },
      body: { title, content, metadata, expected_version: doc.version },
    })
  );

  return describe({ ...saved, title, content, metadata });
};

const actions = {
  'listar-receitas': async (context: Context, input: Input) => {
    const terms = toSlug(input.busca ?? '')
      .split('-')
      .filter(Boolean);
    const found = (await list(context, '/receitas'))
      .filter(({ title, metadata }) => {
        const situacao = metadata.rascunho ? 'rascunho' : 'publicada';
        const text = `${toSlug(title)}-${toSlug(metadata.keywords ?? '')}`;
        return (
          terms.every((term) => text.includes(term)) &&
          (!input.categoria ||
            metadata.categorias?.includes(input.categoria)) &&
          (!input.situacao || input.situacao === situacao) &&
          (input.validada === undefined ||
            input.validada === !!metadata.validada_em)
        );
      })
      .sort((a, b) =>
        (b.metadata.atualizado_em ?? '').localeCompare(
          a.metadata.atualizado_em ?? ''
        )
      );

    return {
      total: found.length,
      receitas: found.slice(0, input.limite ?? 20).map(summarize),
    };
  },

  'ler-receita': async (context: Context, input: Input) =>
    describe(await findRecipe(context, input.slug)),

  'criar-receita': async (context: Context, input: Input) => {
    const { naturali, project_id } = context;
    const nome = (input.nome ?? '').trim();
    const receita = input.receita ?? '';
    const slug = toSlug(nome);
    if (!slug) throw new Refusal('Informe o nome da receita.');
    refuse(await getTextProblems(receita));

    const [names, recipes] = await Promise.all([
      getCategoryNames(context, input.categorias ?? []),
      list(context, '/receitas'),
      checkEbook(context, input.mostrar_ebook),
    ]);
    if (recipes.some(({ metadata }) => metadata.slug === slug)) {
      throw new Refusal(
        `Já existe uma receita com o slug "${slug}". Edite-a com atualizar-receita ou use outro nome.`
      );
    }

    const now = new Date().toISOString();
    const { mostrar_ebook, ...fields } = pickMetadata(input);
    const metadata: Metadata = {
      categorias: [],
      ...fields,
      ...(mostrar_ebook ? { mostrar_ebook } : {}),
      slug,
      criado_em: now,
      atualizado_em: now,
      imagens: [],
      rascunho: true,
    };
    const content = buildRecipeContent({
      nome,
      descricao: metadata.descricao ?? '',
      categorias: names,
      receita,
    });
    const doc = await unwrap(
      naturali.documents.createDocument({
        path: { project_id },
        body: { path: `/receitas/${slug}.md`, title: nome, content, metadata },
      })
    );

    return describe({ ...doc, title: nome, content, metadata });
  },

  'atualizar-receita': async (context: Context, input: Input) => {
    if (input.receita !== undefined)
      refuse(await getTextProblems(input.receita));
    const nome = input.nome?.trim();
    if (nome === '') throw new Refusal('O nome não pode ficar vazio.');

    const [doc] = await Promise.all([
      findRecipe(context, input.slug),
      checkEbook(context, input.mostrar_ebook),
    ]);
    const imagens = input.fotos?.map(({ url, alt }) => {
      const image = doc.metadata.imagens?.find((item) => item.url === url);
      if (!image) {
        throw new Refusal(
          `A receita não tem a foto ${url}. Fotos novas entram com adicionar-fotos.`
        );
      }
      return alt === undefined ? image : { ...image, alt };
    });

    // Sem este registro, adicionar-fotos traria de volta uma foto retirada
    const removed = imagens
      ? (doc.metadata.imagens ?? []).flatMap(({ url }) =>
          url && !imagens.some((image) => image.url === url) ? [url] : []
        )
      : [];
    const metadata = {
      ...pickMetadata(input),
      ...(imagens
        ? {
            imagens,
            fotos_retiradas: [
              ...(doc.metadata.fotos_retiradas ?? []),
              ...removed,
            ],
          }
        : {}),
    };
    const receita = input.receita;

    // No ar, a receita não pode perder o que é exigido para publicar
    if (!doc.metadata.rascunho) {
      const before = await getPublishProblems(doc);
      const after = await getPublishProblems({
        ...doc,
        content: receita ?? doc.content,
        metadata: { ...doc.metadata, ...metadata },
      });
      refuse(after.filter((problem) => !before.includes(problem)));
    }

    return save(context, doc, {
      nome,
      receita,
      metadata: {
        ...metadata,
        // A validação vale para a receita como a pessoa a conferiu
        ...(changesRecipe(doc, input) ? { validada_em: undefined } : {}),
      },
    });
  },

  'proxima-receita-para-conferir': async (context: Context, input: Input) => {
    const recipes = await list(context, '/receitas');
    const pending = recipes.filter(({ metadata }) => !metadata.validada_em);
    const [next] = pending
      .filter(({ metadata }) => !input.pular?.includes(metadata.slug))
      .sort(
        (a, b) =>
          getUrgency(a) - getUrgency(b) ||
          a.title.localeCompare(b.title, 'pt-BR')
      );

    return {
      faltam: pending.length,
      validadas: recipes.length - pending.length,
      receita: next
        ? await describe(await findRecipe(context, next.metadata.slug))
        : null,
    };
  },

  'validar-receita': async (context: Context, input: Input) => {
    const doc = await findRecipe(context, input.slug);
    const validada = input.validada ?? true;
    if (validada) refuse(await getPublishProblems(doc));

    return save(context, doc, {
      metadata: {
        validada_em: validada ? new Date().toISOString() : undefined,
        // O conteúdo não mudou, e a página mostra esta data
        atualizado_em: doc.metadata.atualizado_em,
      },
    });
  },

  'publicar-receita': async (context: Context, input: Input) => {
    const doc = await findRecipe(context, input.slug);
    if (!doc.metadata.rascunho) return describe(doc);
    refuse(await getPublishProblems(doc));

    const now = new Date().toISOString();
    // A data da página é a da primeira publicação, não a do rascunho
    const isFirst = !doc.metadata.publicado_em && !doc.metadata.strapi_id;

    return save(context, doc, {
      metadata: {
        rascunho: false,
        ...(isFirst ? { publicado_em: now, criado_em: now } : {}),
      },
    });
  },

  'despublicar-receita': async (context: Context, input: Input) =>
    save(context, await findRecipe(context, input.slug), {
      metadata: { rascunho: true },
    }),

  'preparar-envio-de-fotos': async (context: Context, input: Input) => {
    const { naturali, project_id } = context;
    const { metadata } = await findRecipe(context, input.slug);
    const batch = Date.now();
    const urls = await Promise.all(
      Array.from({ length: input.quantidade ?? 5 }, (_, index) =>
        unwrap(
          naturali.files.createPresignedUrl({
            path: { project_id },
            body: {
              prefix: `${PHOTOS_DIR}/${metadata.slug}`,
              filename: `${batch}-${index + 1}.jpg`,
              content_type: 'image/jpeg',
              max_bytes: MAX_PHOTO_BYTES,
            },
          })
        )
      )
    );
    const tokens = urls.map(({ upload_url }) => upload_url.split('/').pop()!);

    return {
      link: `${BASE_URL}/enviar-fotos${buildUploadHash({ projectId: project_id, tokens })}`,
      validade: '15 minutos',
      proximo_passo:
        'Mostre o link à pessoa. Quando ela disser que enviou, use adicionar-fotos.',
    };
  },

  'adicionar-fotos': async (context: Context, input: Input) => {
    const { naturali, project_id } = context;
    const doc = await findRecipe(context, input.slug);
    const current = doc.metadata.imagens ?? [];
    const removed = doc.metadata.fotos_retiradas ?? [];
    const getPhotoUrl = (id: string) => `${BASE_URL}/fotos/${id}.jpg`;

    const files = (
      await listAll((cursor) =>
        naturali.files.listFiles({
          path: { project_id },
          query: {
            path_prefix: `${PHOTOS_DIR}/${doc.metadata.slug}`,
            limit: 100,
            ...(cursor ? { cursor } : {}),
          },
        })
      )
    )
      .filter(({ id }) => {
        const url = getPhotoUrl(id);
        return (
          !removed.includes(url) && !current.some((image) => image.url === url)
        );
      })
      .sort((a, b) => a.path.localeCompare(b.path, 'pt-BR', { numeric: true }));
    if (files.length === 0) {
      throw new Refusal(
        'Nenhuma foto nova chegou. Confira se o envio terminou ou crie outro link.'
      );
    }

    const added = await Promise.all(
      files.map(async ({ id }) => {
        const { content } = await unwrap(
          naturali.files.downloadFileBase64({
            path: { project_id, file_id: id },
          })
        );
        const size = getJpegSize(decodeBase64(content));
        return size && { url: getPhotoUrl(id), ...size, mime: 'image/jpeg' };
      })
    );
    const valid = added.filter((image) => image !== null);
    if (valid.length === 0) {
      throw new Refusal('Os arquivos enviados não são fotos JPEG.');
    }

    return save(context, doc, {
      metadata: { imagens: [...current, ...valid] },
    });
  },

  'listar-categorias': async (context: Context) =>
    (await list(context, '/categorias'))
      .map(({ title, metadata }) => ({ nome: title, slug: metadata.slug }))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),

  'listar-ebooks': async (context: Context) =>
    (await list(context, '/ebooks')).map(({ title, metadata }) => ({
      titulo: title,
      slug: metadata.slug,
      preco: metadata.preco,
      versao: metadata.versao,
      secoes: metadata.secoes ?? [],
      ebooks_recomendados: metadata.ebooks_recomendados ?? [],
    })),

  'gerar-ebook': generateEbook,
  'baixar-ebook': getEbookPdfLink,

  'ver-desempenho': getOverview,
  'receitas-mais-vistas': getTopRecipes,
  'desempenho-dos-ebooks': getEbooksPerformance,
};

/**
 * Função do naturali por trás do MCP de admin. Cada ferramenta de
 * `template.yaml` fixa a sua `acao`.
 */
export default async function cmsAdmin(input: Input, context: Context) {
  if (!Object.hasOwn(actions, input.acao)) {
    throw new Error(`Ação desconhecida: ${input.acao}`);
  }

  try {
    return await actions[input.acao as keyof typeof actions](context, input);
  } catch (error) {
    if (error instanceof Refusal) return { erro: error.message };
    throw error;
  }
}

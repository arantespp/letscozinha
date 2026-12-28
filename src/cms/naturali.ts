import type { RecipeTimes } from '../methods/recipeTimes';
import type { Category, CategoryForCard } from './categories';
import type { Ebook } from './ebooks';
import type { Recipe, SimplifiedRecipe } from './recipes';
import type { CMSImage, CMSMeta } from './types';
import { PHOTOS_DIR, getDocumentBody } from './naturaliDocument';
import {
  dropDissimilar,
  matchesIntents,
  meetsRestrictions,
  parseSearch,
  words,
} from './recipeSearch';

/**
 * Conteúdo do site no naturali. Cada conteúdo é um documento: corpo em Markdown
 * e campos em `metadata`.
 */

/**
 * Validade da listagem em memória. Cada instância do site tem a sua, então
 * `/api/content-changed` espera esse tempo antes de regenerar as páginas: até lá,
 * alguma delas pode ainda ter a versão anterior do conteúdo.
 */
export const LISTING_TTL_MS =
  process.env.NEXT_PHASE === 'phase-production-build' ? 300_000 : 3_000;

const MAX_ATTEMPTS = 4;

type Metadata = {
  slug: string;
  strapi_id?: string;
  criado_em: string;
  atualizado_em?: string;
  keywords?: string;
  meta_descricao?: string;
  descricao?: string;
  categorias?: string[];
  imagens?: CMSImage[];
  instagram_posts?: string[];
  mostrar_ebook?: string;
  rendimento?: string;
  /** Receita que o admin ainda não publicou */
  rascunho?: boolean;
  subtitulo?: string;
  versao?: number;
  preco?: number;
  checkout_url?: string;
  mensagem_final?: string;
  mensagem_final_despedida?: string;
  imagem?: CMSImage;
  pdf?: string;
  /** PDF feito por `gerar-ebook`, em partes; vale no lugar de `pdf` */
  pdf_partes?: string[];
  resumo?: string;
  receitas_favoritas?: string[];
  ebooks_favoritos?: string[];
} & RecipeTimes;

type Doc = {
  id: string;
  path: string;
  title: string;
  version: number;
  metadata: Metadata;
};

const getApiUrl = (path: string) =>
  `https://api.naturali.ai/v1/projects/${process.env.NATURALI_PROJECT_ID}${path}`;

const request = async <T>(path: string, body?: unknown): Promise<T> => {
  const url = getApiUrl(path);

  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: `Bearer ${process.env.NATURALI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    }).catch((error: unknown) => {
      if (attempt >= MAX_ATTEMPTS) throw error;
      return null;
    });

    if (response?.ok) return (await response.json()) as T;

    const retryable =
      !response || response.status === 429 || response.status >= 500;

    if (!retryable || attempt >= MAX_ATTEMPTS) {
      throw new Error(`naturali request failed (${response?.status}): ${path}`);
    }

    await new Promise((resolve) =>
      setTimeout(resolve, 1000 * 2 ** (attempt - 1))
    );
  }
};

let listing: { docs: Promise<Doc[]>; expires: number } | null = null;

const fetchListing = async () => {
  const docs: Doc[] = [];
  let cursor: string | null = null;

  do {
    const page: { data: Doc[]; next_cursor: string | null } = await request(
      `/documents?limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`
    );
    docs.push(...page.data);
    cursor = page.next_cursor;
  } while (cursor);

  return docs;
};

/** Todos os documentos sem o corpo: a listagem da API não o devolve. */
const getDocs = (): Promise<Doc[]> => {
  if (!listing || listing.expires < Date.now()) {
    const previous = listing?.docs;
    const docs = fetchListing().catch((error) => {
      if (previous) return previous;
      listing = null;
      throw error;
    });
    listing = { docs, expires: Date.now() + LISTING_TTL_MS };
  }

  return listing.docs;
};

const bodies = new Map<string, { version: number; body: Promise<string> }>();

const getBody = (doc: Doc): Promise<string> => {
  const cached = bodies.get(doc.id);
  if (cached?.version === doc.version) return cached.body;

  const body = request<{ content: string | null }>(`/documents/${doc.id}`).then(
    ({ content }) => getDocumentBody(content)
  );
  body.catch(() => bodies.delete(doc.id));
  bodies.set(doc.id, { version: doc.version, body });

  return body;
};

const inDir = (docs: Doc[], dir: string) =>
  docs.filter((doc) => doc.path.startsWith(`${dir}/`));

/** O tipo do CMS exige um `id` numérico; ele só serve de chave de lista. */
const toNumericId = (value: string) =>
  [...value].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) | 0, 7) >>>
  0;

const base = (doc: Doc) => ({
  id: toNumericId(doc.id),
  documentId: doc.metadata.strapi_id ?? doc.id,
  slug: doc.metadata.slug,
  createdAt: doc.metadata.criado_em,
  updatedAt: doc.metadata.atualizado_em ?? doc.metadata.criado_em,
  publishedAt: doc.metadata.criado_em,
  keywords: doc.metadata.keywords ?? null!,
  meta_descricao: doc.metadata.meta_descricao ?? null!,
});

const toCategory = (doc: Doc, descricao = ''): Category => ({
  ...base(doc),
  nome: doc.title,
  descricao,
  imagens: doc.metadata.imagens ?? [],
});

const toEbook = (doc: Doc, paginaWebsite = ''): Ebook => {
  const { metadata } = doc;

  return {
    ...base(doc),
    titulo: doc.title,
    subtitulo: metadata.subtitulo ?? '',
    descricao: metadata.descricao ?? '',
    versao: metadata.versao ?? 0,
    preco: metadata.preco ?? null,
    checkout_url: metadata.checkout_url ?? null,
    mensagem_final: metadata.mensagem_final ?? '',
    mensagem_final_despedida: metadata.mensagem_final_despedida ?? null,
    imagem: metadata.imagem!,
    pdf: { url: metadata.pdf ?? '', partes: metadata.pdf_partes ?? [] },
    pagina_website: paginaWebsite,
  };
};

const toRecipe = (doc: Doc, docs: Doc[], receita = ''): Recipe => {
  const { metadata } = doc;
  const categories = inDir(docs, '/categorias');
  const ebook = inDir(docs, '/ebooks').find(
    ({ metadata: { slug } }) => slug === metadata.mostrar_ebook
  );

  return {
    ...base(doc),
    nome: doc.title,
    descricao: metadata.descricao ?? '',
    receita,
    imagens: metadata.imagens ?? [],
    instagram_posts: (metadata.instagram_posts ?? []).map((url) => ({ url })),
    categorias: (metadata.categorias ?? []).flatMap((slug) =>
      categories
        .filter((category) => category.metadata.slug === slug)
        .map((category) => ({
          documentId: base(category).documentId,
          nome: category.title,
          slug,
        }))
    ),
    ...(ebook ? { mostrar_ebook: toEbook(ebook) } : {}),
    // Next.js recusa `undefined` em props
    ...Object.fromEntries(
      (
        ['tempo_preparo_min', 'tempo_cozimento_min', 'rendimento'] as const
      ).flatMap((key) =>
        metadata[key] === undefined ? [] : [[key, metadata[key]]]
      )
    ),
  };
};

const recipeDocs = (docs: Doc[]) =>
  inDir(docs, '/receitas').filter((doc) => !doc.metadata.rascunho);

const paginate = <T>(items: T[], page: number, pageSize: number) => ({
  data: items.slice((page - 1) * pageSize, page * pageSize),
  meta: {
    pagination: {
      page,
      pageSize,
      pageCount: Math.max(1, Math.ceil(items.length / pageSize)),
      total: items.length,
    },
  } satisfies CMSMeta,
});

const byUpdatedAt = (a: Recipe, b: Recipe) =>
  b.updatedAt.localeCompare(a.updatedAt);

const byCreatedAt = (a: Recipe, b: Recipe) =>
  a.createdAt.localeCompare(b.createdAt);

export const getRecipes = async (args: {
  documentIds?: string[];
  slugs?: string[];
  categoryDocumentId?: string;
  page: number;
  pageSize: number;
  sort?: 'updatedAt';
}) => {
  const docs = await getDocs();
  const recipes = recipeDocs(docs)
    .map((doc) => toRecipe(doc, docs))
    .filter(
      (recipe) =>
        (!args.documentIds || args.documentIds.includes(recipe.documentId)) &&
        (!args.slugs || args.slugs.includes(recipe.slug)) &&
        (!args.categoryDocumentId ||
          recipe.categorias?.some(
            ({ documentId }) => documentId === args.categoryDocumentId
          ))
    )
    .sort(args.sort === 'updatedAt' ? byUpdatedAt : byCreatedAt);

  return paginate(recipes, args.page, args.pageSize);
};

export const getAllRecipes = async () => {
  const docs = await getDocs();
  const allRecipes: Recipe[] = [];
  const queue = recipeDocs(docs);

  // Lotes pequenos: a API limita 3.000 requisições por IP a cada 5 minutos
  while (queue.length > 0) {
    allRecipes.push(
      ...(await Promise.all(
        queue
          .splice(0, 10)
          .map(async (doc) => toRecipe(doc, docs, await getBody(doc)))
      ))
    );
  }

  return { allRecipes: allRecipes.sort(byCreatedAt) };
};

export const getRecipe = async (
  args: { documentId: string } | { slug: string }
) => {
  const docs = await getDocs();
  const doc = recipeDocs(docs).find((item) =>
    'slug' in args
      ? item.metadata.slug === args.slug
      : base(item).documentId === args.documentId
  );

  return doc ? toRecipe(doc, docs, await getBody(doc)) : undefined;
};

export const getAllSimplifiedRecipes = async () => {
  const docs = await getDocs();
  const allSimplifiedRecipes: SimplifiedRecipe[] = recipeDocs(docs)
    .map((doc) => toRecipe(doc, docs))
    .sort(byUpdatedAt)
    .map(({ documentId, nome, slug, updatedAt }) => ({
      documentId,
      nome,
      slug,
      updatedAt,
    }));

  return { allSimplifiedRecipes };
};

const byName = (a: CategoryForCard, b: CategoryForCard) =>
  a.nome.localeCompare(b.nome, 'pt-BR');

/** Sem `descricao`, que é o corpo e custa uma requisição por categoria. */
export const getCategoriesForCard = async (): Promise<CategoryForCard[]> => {
  const docs = inDir(await getDocs(), '/categorias');

  return docs.map((doc) => toCategory(doc)).sort(byName);
};

export const getAllCategories = async () => {
  const docs = inDir(await getDocs(), '/categorias');
  const allCategories = await Promise.all(
    docs.map(async (doc) => toCategory(doc, await getBody(doc)))
  );

  return {
    allCategories: allCategories.sort(byName),
  };
};

export const getAllEbooks = async () => {
  const docs = inDir(await getDocs(), '/ebooks');
  const allEbooks = await Promise.all(
    docs.map(async (doc) => toEbook(doc, await getBody(doc)))
  );

  return {
    allEbooks: allEbooks.sort((a, b) => (b.preco ?? 0) - (a.preco ?? 0)),
  };
};

const findPage = async (slug: string) => {
  const doc = (await getDocs()).find(
    ({ path }) => path === `/paginas/${slug}.md`
  );
  if (!doc) throw new Error(`Página não encontrada no naturali: ${slug}`);

  return doc;
};

export const getHome = async () => {
  const doc = await findPage('home');
  const { receitas_favoritas = [], ebooks_favoritos = [] } = doc.metadata;
  const [{ data: recipes }, descricao, docs] = await Promise.all([
    getRecipes({ slugs: receitas_favoritas, page: 1, pageSize: 100 }),
    getBody(doc),
    getDocs(),
  ]);
  // Só viram cards, que não usam `pagina_website`: dispensa o corpo de cada um
  const ebooks = inDir(docs, '/ebooks').map((ebook) => toEbook(ebook));
  const pick = <T extends { slug: string }>(items: T[], slugs: string[]) =>
    slugs.flatMap((slug) => items.filter((item) => item.slug === slug));

  return {
    id: toNumericId(doc.id),
    documentId: doc.id,
    titulo: doc.title,
    descricao,
    receitas_favoritas_titulo: '',
    receitas_favoritas: pick(recipes, receitas_favoritas),
    ebooks_favoritos_titulo: '',
    ebooks_favoritos: pick(ebooks, ebooks_favoritos),
  };
};

export const getLets = async () => {
  const doc = await findPage('lets');

  return {
    id: toNumericId(doc.id),
    documentId: doc.id,
    nome: doc.title,
    resumo: doc.metadata.resumo ?? '',
    texto_completo: await getBody(doc),
    imagem: doc.metadata.imagem!,
  };
};

export const getPoliticas = async () => {
  const [privacidade, termos] = await Promise.all([
    findPage('politica-de-privacidade'),
    findPage('termos-de-uso'),
  ]);

  return {
    id: toNumericId(privacidade.id),
    documentId: privacidade.id,
    politica_de_privacidade: await getBody(privacidade),
    termos_de_uso: await getBody(termos),
  };
};

type KnowledgeResult = {
  document_id: string;
  content: string;
  similarity_score: number;
};

const searchKnowledge = async (args: {
  dir: string;
  query?: string;
  document_ids?: string[];
  similar_to_document_id?: string;
  limit: number;
}) => {
  const { dir, ...search } = args;
  const { results } = await request<{ results: KnowledgeResult[] }>(
    '/knowledge/search',
    {
      ...search,
      document_paths: [`${dir}/`],
      include_memories: false,
      include_tasks: false,
    }
  );

  return results;
};

/**
 * Posição da receita na busca textual: 0 quando todo termo inicia uma palavra
 * do nome, 1 quando inicia uma palavra dos demais campos, null sem resultado.
 */
export const rankTextMatch = (args: {
  search: string;
  nome: string;
  outros: string;
}): 0 | 1 | null => {
  const terms = words(args.search);
  if (terms.length === 0) return null;

  const matches = (text: string) => {
    const candidates = words(text);
    return terms.every((term) =>
      candidates.some((candidate) => candidate.startsWith(term))
    );
  };

  if (matches(args.nome)) return 0;
  return matches(`${args.nome} ${args.outros}`) ? 1 : null;
};

/** Máximo que a API devolve por busca */
const MAX_SEARCH_RESULTS = 100;

/**
 * Busca textual em memória (sem acento, por início de palavra), completada pela
 * busca semântica do naturali. As intenções ("jantar", "leve") vêm das
 * categorias e as restrições ("sem carne"), do texto da receita.
 */
export const searchRecipes = async (args: {
  search: string;
  limit: number;
}): Promise<Recipe[]> => {
  const docs = await getDocs();
  const recipes = recipeDocs(docs);
  const { text, intents, restrictions } = parseSearch(args.search);

  const resumo = ({ metadata }: Doc) =>
    `${metadata.keywords ?? ''} ${metadata.descricao ?? ''}`;
  const isIntended = ({ metadata }: Doc) =>
    matchesIntents({ intents, categorias: metadata.categorias ?? [] });

  const rankByText = (search: string) =>
    recipes
      .map((doc) => ({
        doc,
        rank: rankTextMatch({ search, nome: doc.title, outros: resumo(doc) }),
      }))
      .filter(({ rank }) => rank !== null)
      .sort((a, b) => a.rank! - b.rank!)
      .map(({ doc }) => doc);

  const isAllowed = (doc: Doc, content: string) =>
    meetsRestrictions({
      restrictions,
      recipe: {
        title: doc.title,
        resumo: resumo(doc),
        categorias: doc.metadata.categorias ?? [],
        content,
      },
    });

  // Sem o corpo, a receita só pode ser reprovada pelo que a listagem já diz
  const pool = recipes.filter(
    (doc) => isAllowed(doc, '') && (text !== '' || isIntended(doc))
  );
  const textual = rankByText(text).filter((doc) => pool.includes(doc));

  const results =
    pool.length === 0 ||
    (textual.length >= args.limit && restrictions.length === 0)
      ? []
      : await searchKnowledge({
          dir: '/receitas',
          query: text || intents.at(-1)?.query || args.search,
          // Com mais candidatas que isso, a API não devolveria todas mesmo
          ...(pool.length <= MAX_SEARCH_RESULTS
            ? { document_ids: pool.map(({ id }) => id) }
            : {}),
          limit: MAX_SEARCH_RESULTS,
        }).catch((error) => {
          console.error('naturali search error:', error);
          return [];
        });

  const contents = new Map(
    results.map((item) => [item.document_id, item.content])
  );
  // Corta os pouco parecidos depois das restrições, para comparar só o que resta
  const allowed = results.flatMap((item) =>
    pool
      .filter(
        (doc) => doc.id === item.document_id && isAllowed(doc, item.content)
      )
      .map((doc) => ({ doc, similarity_score: item.similarity_score }))
  );
  const similar = text ? dropDissimilar(allowed) : allowed;
  // Nada parecido respeita a restrição: vale mais mostrar o que a respeita
  const semantic = (
    similar.length === 0 && restrictions.length > 0 ? allowed : similar
  ).map(({ doc }) => doc);

  const candidates = [
    ...new Set([...textual, ...semantic, ...(text ? [] : pool)]),
  ];
  const ranked = [
    ...candidates.filter(isIntended),
    ...candidates.filter((doc) => !isIntended(doc)),
  ];

  const found: Doc[] = [];
  for (const doc of ranked) {
    if (found.length >= args.limit) break;

    if (
      restrictions.length === 0 ||
      isAllowed(doc, contents.get(doc.id) ?? (await getBody(doc)))
    ) {
      found.push(doc);
    }
  }

  return found.map((doc) => toRecipe(doc, docs));
};

/**
 * Ids mais parecidos com a receita. Compara documentos já indexados: não gera
 * embedding, então basta à chave do site a permissão de leitura.
 */
const searchSimilar = async (args: {
  recipe: Recipe;
  dir: string;
  limit: number;
}) => {
  const source = recipeDocs(await getDocs()).find(
    (doc) => doc.metadata.slug === args.recipe.slug
  );

  if (!source) return [];

  const results = await searchKnowledge({
    dir: args.dir,
    similar_to_document_id: source.id,
    limit: args.limit,
  });

  return [...new Set(results.map(({ document_id }) => document_id))];
};

export const searchSimilarRecipes = async ({ recipe }: { recipe: Recipe }) => {
  const docs = await getDocs();
  const recipes = recipeDocs(docs);
  const ids = await searchSimilar({ recipe, dir: '/receitas', limit: 4 });

  return ids.flatMap((id) =>
    recipes.filter((doc) => doc.id === id).map((doc) => toRecipe(doc, docs))
  );
};

export const getRecommendedEbook = async (recipe: Recipe) => {
  const ebooks = inDir(await getDocs(), '/ebooks');
  const [id] = await searchSimilar({ recipe, dir: '/ebooks', limit: 1 });
  const ebook = ebooks.find((doc) => doc.id === id);

  return ebook ? toEbook(ebook, await getBody(ebook)) : null;
};

/** Nomes das receitas que só o e-book traz completas, as mais novas primeiro. */
export const getExclusiveRecipeNames = async (ebook: { slug: string }) =>
  recipeDocs(await getDocs())
    .filter((doc) => doc.metadata.mostrar_ebook === ebook.slug)
    .sort((a, b) => b.metadata.criado_em.localeCompare(a.metadata.criado_em))
    .map((doc) => doc.title);

/** Páginas a revalidar para um evento `documents.*` do naturali. */
export const getPathsToRevalidate = (document: {
  path?: string | null;
  metadata?: { categorias?: string[] };
}): string[] => {
  const [, dir, file] = /^\/([^/]+)\/(.+)\.md$/.exec(document.path ?? '') ?? [];

  if (dir === 'receitas') {
    return [
      '/',
      '/categorias',
      '/receitas/todas-as-receitas',
      `/receitas/${file}`,
      ...(document.metadata?.categorias ?? []).map(
        (slug) => `/categorias/${slug}`
      ),
    ];
  }
  if (dir === 'categorias') return ['/', '/categorias', `/categorias/${file}`];
  if (dir === 'ebooks') return ['/', '/ebooks', `/ebooks/${file}`];
  if (dir !== 'paginas') return [];
  if (file === 'home') return ['/'];
  return file === 'lets' ? ['/', '/conheca-a-lets'] : [`/${file}`];
};

const getFile = (path: string) =>
  fetch(getApiUrl(`/files/${path}`), {
    headers: { Authorization: `Bearer ${process.env.NATURALI_API_KEY}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  });

const downloadFile = async (fileId: string): Promise<Buffer> => {
  const content = await getFile(`${fileId}/download`);
  if (!content.ok) {
    throw new Error(`naturali request failed: ${content.status}`);
  }

  return Buffer.from(await content.arrayBuffer());
};

/** O PDF gerado pelo admin; as partes existem pelo limite de envio da API. */
export const getEbookPdf = async (partes: string[]): Promise<Buffer> =>
  Buffer.concat(await Promise.all(partes.map(downloadFile)));

/**
 * Foto enviada pelo admin; null quando o arquivo não existe ou não é uma foto
 * pública. O projeto guarda outros arquivos, que não podem sair por aqui.
 */
export const getPhoto = async (fileId: string): Promise<Buffer | null> => {
  if (!/^file_[A-Za-z0-9]+$/.test(fileId)) return null;

  const record = await getFile(fileId);
  if (record.status === 404) return null;
  if (!record.ok) throw new Error(`naturali request failed: ${record.status}`);

  const file = (await record.json()) as {
    path: string | null;
    content_type: string | null;
  };
  if (
    !file.path?.startsWith(`${PHOTOS_DIR}/`) ||
    file.content_type !== 'image/jpeg'
  ) {
    return null;
  }

  return downloadFile(fileId);
};

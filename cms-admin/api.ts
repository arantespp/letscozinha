import type { CMSImage } from '../src/cms/types';

/** O que falta na receita, tirado do texto dela, para a pessoa confirmar. */
export type Suggestions = {
  /** O que resolver antes do resto, como um alimento que contradiz a categoria */
  alerta?: string;
  /** Lista em Markdown; "(?)" marca a quantidade que o texto não diz */
  ingredientes?: string;
  tempo_cozimento?: string;
  rendimento?: string;
};

/** Uma seção do e-book, na ordem em que aparece no PDF. */
export type EbookSection = {
  tipo: 'receita' | 'capitulo' | 'texto';
  /** Slug da receita */
  receita?: string;
  bonus?: boolean;
  /** A cor desta receita pinta o título na capa */
  cor_da_capa?: boolean;
  titulo?: string;
  descricao?: string;
  /** Markdown */
  texto?: string;
};

/** Campos de `metadata` que o admin lê ou grava; os demais são preservados. */
export type Metadata = {
  slug: string;
  criado_em?: string;
  atualizado_em?: string;
  publicado_em?: string;
  rascunho?: boolean;
  descricao?: string;
  meta_descricao?: string;
  keywords?: string;
  categorias?: string[];
  imagens?: Partial<CMSImage>[];
  /** URLs que saíram da receita, para não voltarem */
  fotos_retiradas?: string[];
  instagram_posts?: string[];
  mostrar_ebook?: string;
  tempo_preparo_min?: number;
  tempo_cozimento_min?: number;
  rendimento?: string;
  /** Quando uma pessoa conferiu a receita como ela está */
  validada_em?: string;
  /** Só até a receita ser validada; o site não mostra */
  sugestoes?: Suggestions;
  preco?: number;
  // Só de e-books
  subtitulo?: string;
  mensagem_final?: string;
  mensagem_final_despedida?: string;
  imagem?: Partial<CMSImage>;
  /** Fundo da capa; sem ela, a capa é um mosaico das receitas */
  capa_plano_de_fundo?: Partial<CMSImage>;
  secoes?: EbookSection[];
  ebooks_recomendados?: string[];
  versao?: number;
  /** Arquivos do naturali que, juntos nesta ordem, são o PDF */
  pdf_partes?: string[];
  // Só da página da autora
  ebook_sobre_mim?: string;
  /** Endereço da foto vertical */
  ebook_foto?: string;
  [key: string]: unknown;
};

export type Doc = {
  id: string;
  path: string;
  title: string;
  version: number;
  content?: string | null;
  metadata: Metadata;
};

export type PhotoFile = { id: string; path: string; created_at: string };

type Page<T> = { data: T[]; next_cursor: string | null };

type Result<T> = Promise<{
  data?: T;
  error?: { error?: { code?: string; message?: string } };
}>;

type Path<Extra = unknown> = { path: { project_id: string } & Extra };

/** A parte do SDK do naturali que a função usa. */
export type Naturali = {
  documents: {
    listDocuments: (
      args: Path & {
        query: { path_prefix: string; limit: number; cursor?: string };
      }
    ) => Result<Page<Doc>>;
    getDocument: (args: Path<{ document_id: string }>) => Result<Doc>;
    createDocument: (
      args: Path & {
        body: {
          path: string;
          title: string;
          content: string;
          metadata: Metadata;
        };
      }
    ) => Result<Doc>;
    updateDocument: (
      args: Path<{ document_id: string }> & {
        body: {
          title: string;
          content: string;
          metadata: Metadata;
          expected_version: number;
        };
      }
    ) => Result<Doc>;
  };
  files: {
    listFiles: (
      args: Path & {
        query: { path_prefix: string; limit: number; cursor?: string };
      }
    ) => Result<Page<PhotoFile>>;
    downloadFileBase64: (
      args: Path<{ file_id: string }>
    ) => Result<{ content: string }>;
    createPresignedUrl: (
      args: Path & {
        body: {
          prefix: string;
          filename: string;
          content_type: string;
          max_bytes: number;
        };
      }
    ) => Result<{ upload_url: string }>;
  };
  tools: {
    callTool: (
      args: Path<{ tool_id: string }> & {
        body: { input: Record<string, unknown> };
      }
    ) => Result<unknown>;
  };
};

export type Context = { naturali: Naturali; project_id: string };

/** Recusa que a pessoa pode resolver; chega ao assistente como `erro`. */
export class Refusal extends Error {}

/** O dado da resposta, ou um erro com a mensagem da API. */
export const unwrap = async <T>(result: Result<T>): Promise<T> => {
  const { data, error } = await result;
  if (error || data === undefined) {
    if (error?.error?.code === 'VERSION_CONFLICT') {
      throw new Refusal(
        'O conteúdo mudou enquanto era editado. Leia de novo e repita a alteração.'
      );
    }
    throw new Error(error?.error?.message ?? 'O naturali não respondeu.');
  }
  return data;
};

/** Todas as páginas de uma listagem. */
export const listAll = async <T>(
  getPage: (cursor?: string) => Result<Page<T>>
): Promise<T[]> => {
  const items: T[] = [];
  let cursor: string | undefined;

  do {
    const page: Page<T> = await unwrap(getPage(cursor));
    items.push(...page.data);
    cursor = page.next_cursor ?? undefined;
  } while (cursor);

  return items;
};

/** Todos os documentos de uma pasta. */
export const list = ({ naturali, project_id }: Context, dir: string) =>
  listAll<Doc>((cursor) =>
    naturali.documents.listDocuments({
      path: { project_id },
      query: {
        path_prefix: dir,
        limit: 100,
        ...(cursor ? { cursor } : {}),
      },
    })
  );

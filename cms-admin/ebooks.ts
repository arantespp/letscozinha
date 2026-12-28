import {
  Refusal,
  list,
  unwrap,
  type Context,
  type Doc,
  type EbookSection,
} from './api';
import type { EbookInput, PdfInput, PdfOutput } from './ebook-pdf/src/types';
import { getDocumentBody } from '../src/cms/naturaliDocument';

/** Os PDFs ficam fora de `/fotos`, a pasta que o site publica. */
const PDFS_DIR = '/pdfs';

export type EbookRequest = {
  slug?: string;
  /** Troca o conteúdo do e-book; sem isto, vale o que está gravado */
  secoes?: EbookSection[];
  ebooks_recomendados?: string[];
  /** Ferramentas que a de `gerar-ebook` fixa em `template.yaml` */
  pdf_id?: string;
  baixar_foto_id?: string;
  link_id?: string;
};

const findBySlug = (docs: Doc[], slug = '') =>
  docs.find(({ metadata }) => metadata.slug === slug);

const findEbook = (ebooks: Doc[], slug = '') => {
  const found = findBySlug(ebooks, slug);
  if (!found) {
    throw new Refusal(
      `Não existe e-book com o slug "${slug}". Veja listar-ebooks.`
    );
  }
  return found;
};

const getRecipe = async (context: Context, docs: Doc[], slug?: string) => {
  const found = findBySlug(docs, slug);
  if (!found) {
    throw new Refusal(
      `Não existe receita com o slug "${slug ?? ''}". Procure com listar-receitas.`
    );
  }
  const doc = await unwrap(
    context.naturali.documents.getDocument({
      path: { project_id: context.project_id, document_id: found.id },
    })
  );
  const receita = getDocumentBody(doc.content);
  if (!receita) throw new Refusal(`A receita "${doc.title}" está sem texto.`);

  return { ...doc, receita };
};

const getUrls = (images: Doc['metadata']['imagens'] = []) =>
  images.flatMap(({ url }) => url ?? []);

const buildSections = async (context: Context, sections: EbookSection[]) => {
  if (!sections.some(({ tipo }) => tipo === 'receita')) {
    throw new Refusal(
      'O e-book não tem receitas. Informe em secoes o que ele traz, na ordem.'
    );
  }
  const recipes = await list(context, '/receitas');

  return Promise.all(
    sections.map(async (section): Promise<EbookInput['secoes'][number]> => {
      if (section.tipo === 'receita') {
        const { title, metadata, receita } = await getRecipe(
          context,
          recipes,
          section.receita
        );
        return {
          tipo: 'receita',
          nome: title,
          receita,
          fotos: getUrls(metadata.imagens),
          bonus: section.bonus,
          cor_da_capa: section.cor_da_capa,
        };
      }
      const titulo = section.titulo?.trim();
      if (!titulo)
        throw new Refusal('Todo capítulo ou texto precisa de titulo.');
      if (section.tipo === 'capitulo') {
        return { tipo: 'capitulo', titulo, descricao: section.descricao };
      }
      if (!section.texto?.trim()) {
        throw new Refusal(`Falta o texto da página "${titulo}".`);
      }
      return { tipo: 'texto', titulo, texto: section.texto };
    })
  );
};

const buildRecommended = (ebooks: Doc[], slugs: string[]) =>
  slugs.map((slug) => {
    const { descricao, meta_descricao, imagem } = findEbook(
      ebooks,
      slug
    ).metadata;

    return {
      slug,
      descricao: descricao || meta_descricao || '',
      imagem: imagem?.url,
    };
  });

/** A autora é a página "Conheça a Lets", com um texto próprio para os e-books. */
const getAuthor = async (context: Context): Promise<EbookInput['autora']> => {
  const doc = (await list(context, '/paginas')).find(
    ({ path }) => path === '/paginas/lets.md'
  );
  if (!doc) throw new Error('Falta a página /paginas/lets.md.');

  return {
    nome: doc.title,
    sobre_mim: doc.metadata.ebook_sobre_mim,
    foto: doc.metadata.ebook_foto,
  };
};

const drawPdf = async (
  context: Context,
  toolId: string | undefined,
  input: PdfInput
) => {
  if (!toolId) throw new Error('Falta pdf_id em preset_parameters.');

  const { data, error } = await context.naturali.tools.callTool({
    path: { project_id: context.project_id, tool_id: toolId },
    body: { input },
  });
  if (error || !data) {
    console.error('PDF do e-book', error?.error);
    throw new Refusal(
      'O PDF não ficou pronto, e o e-book continua como estava. Tente de novo em um minuto; se continuar, avise quem cuida do site.'
    );
  }
  return data as PdfOutput;
};

/** O site só entrega o PDF por um link que ele mesmo assina. */
const createLink = async (
  context: Context,
  { link_id, slug }: EbookRequest
) => {
  if (!link_id) throw new Error('Falta link_id em preset_parameters.');

  const { data, error } = await context.naturali.tools.callTool({
    path: { project_id: context.project_id, tool_id: link_id },
    body: { input: { slug } },
  });
  if (error || !data) console.error('Link do e-book', error?.error);

  return (data as { link?: string } | undefined)?.link;
};

/** Link para baixar o PDF que o e-book já tem. */
export const getEbookPdfLink = async (
  context: Context,
  input: EbookRequest
) => {
  const { title, metadata } = findEbook(
    await list(context, '/ebooks'),
    input.slug
  );
  const link = await createLink(context, input);
  if (!link) {
    throw new Refusal(
      'O site não criou o link. Tente de novo em um minuto; se continuar, avise quem cuida do site.'
    );
  }

  return { titulo: title, versao: metadata.versao, link };
};

/** Desenha o PDF do e-book, guarda a versão nova e passa a ser a do e-book. */
export const generateEbook = async (context: Context, input: EbookRequest) => {
  const { naturali, project_id } = context;
  if (!input.baixar_foto_id) {
    throw new Error('Falta baixar_foto_id em preset_parameters.');
  }

  const ebooks = await list(context, '/ebooks');
  const found = findEbook(ebooks, input.slug);
  const doc = await unwrap(
    naturali.documents.getDocument({
      path: { project_id, document_id: found.id },
    })
  );
  const { metadata } = doc;
  const secoes = input.secoes ?? metadata.secoes ?? [];
  const ebooks_recomendados =
    input.ebooks_recomendados ?? metadata.ebooks_recomendados ?? [];
  const versao = (metadata.versao ?? 0) + 1;

  const [sections, autora] = await Promise.all([
    buildSections(context, secoes),
    getAuthor(context),
  ]);
  const { arquivo_id, bytes, indice } = await drawPdf(context, input.pdf_id, {
    ebook: {
      titulo: doc.title,
      subtitulo: metadata.subtitulo,
      autora,
      secoes: sections,
      mensagem_final: metadata.mensagem_final,
      despedida: metadata.mensagem_final_despedida,
      capa: metadata.capa_plano_de_fundo?.url,
      recomendados: buildRecommended(ebooks, ebooks_recomendados),
    },
    pasta: `${PDFS_DIR}/${metadata.slug}`,
    // Uma tentativa que falhou pode ter deixado arquivos da mesma versão
    arquivo: `v${versao}-${Date.now()}`,
    baixar_foto_id: input.baixar_foto_id,
  });

  await unwrap(
    naturali.documents.updateDocument({
      path: { project_id, document_id: doc.id },
      body: {
        title: doc.title,
        content: doc.content ?? '',
        metadata: {
          ...metadata,
          secoes,
          ebooks_recomendados,
          versao,
          pdf_arquivo: arquivo_id,
          atualizado_em: new Date().toISOString(),
        },
        expected_version: doc.version,
      },
    })
  );

  return {
    titulo: doc.title,
    slug: metadata.slug,
    versao,
    // Sem o link, o PDF novo já vale: baixar-ebook cria outro
    link:
      (await createLink(context, input)) ??
      'O PDF está pronto, mas o link falhou. Use baixar-ebook.',
    tamanho_mb: Number((bytes / 1_000_000).toFixed(1)),
    indice,
  };
};

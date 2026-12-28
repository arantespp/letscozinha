/** Um e-book pronto para desenhar, montado pela ação `gerar-ebook` do admin. */

export type Receita = {
  tipo: 'receita';
  nome: string;
  /** Texto da receita, em Markdown */
  receita: string;
  /** Endereços das fotos, da capa em diante */
  fotos: string[];
  bonus?: boolean;
  /** A cor desta receita pinta o título na capa do e-book */
  cor_da_capa?: boolean;
};

export type Capitulo = { tipo: 'capitulo'; titulo: string; descricao?: string };

export type Texto = { tipo: 'texto'; titulo: string; texto: string };

export type Autora = {
  nome: string;
  /** Sem este texto, o e-book sai sem a página "Sobre Mim" */
  sobre_mim?: string;
  /** Foto vertical da página "Sobre Mim" */
  foto?: string;
};

export type Recomendado = { slug: string; descricao: string; imagem?: string };

type EbookBase<Secao> = {
  titulo: string;
  subtitulo?: string;
  autora: Autora;
  secoes: Secao[];
  mensagem_final?: string;
  despedida?: string;
  /** Foto de fundo da capa; sem ela, a capa é um mosaico das receitas */
  capa?: string;
  recomendados?: Recomendado[];
};

export type EbookInput = EbookBase<Receita | Capitulo | Texto>;

/** O que a função recebe. */
export type PdfInput = {
  ebook: EbookInput;
  /** Pasta e nome do PDF, sem extensão */
  pasta: string;
  arquivo: string;
  /** Ferramenta que baixa as fotos do CDN */
  baixar_foto_id: string;
};

/** O que a função devolve. */
export type PdfOutput = {
  /** Arquivos do naturali que, juntos nesta ordem, são o PDF */
  partes: string[];
  bytes: number;
  indice: { titulo: string; pagina: number }[];
};

/** Cores tiradas da foto principal da receita. */
export type Cores = { clara?: string; escura?: string };

export type ReceitaComCores = Receita & { cores?: Cores };

export type Secao = ReceitaComCores | Capitulo | Texto;

/** O e-book com as fotos já baixadas: cada endereço virou um `data:`. */
export type Ebook = EbookBase<Secao>;

/** Uma linha do índice, preenchida enquanto as páginas são desenhadas. */
export type Summary = {
  title: string;
  pageNumber: number;
  isBonus: boolean;
  isChapter?: boolean;
}[];

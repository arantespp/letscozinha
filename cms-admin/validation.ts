import type { Doc, Suggestions } from './api';
import { BODY_MARKER, getDocumentBody } from '../src/cms/naturaliDocument';
import { parseRecipe } from '../src/methods/parseRecipe';

export const toSlug = (nome: string) =>
  nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const hasSection = (receita: string, title: string) =>
  new RegExp(`^## ${title}[ \\t]*$`, 'im').test(receita);

/**
 * Problemas do texto da receita. O site o compila como MDX, que executa código
 * entre chaves e em linhas `import`/`export` e quebra com `<`: nada disso entra.
 * Ingredientes e passos precisam ser lidos pelo mesmo leitor que os mostra.
 */
export const getTextProblems = async (receita: string): Promise<string[]> => {
  const { ingredients, sections } = await parseRecipe(receita);

  return [
    ...(!hasSection(receita, 'Ingredientes')
      ? ['Falta o título "## Ingredientes", seguido de uma lista com "- ".']
      : ingredients.length > 0
        ? []
        : [
            'Não encontrei os ingredientes: em "## Ingredientes", escreva cada um em uma linha com "- " e use "###" para as partes.',
          ]),
    ...(!hasSection(receita, 'Modo de preparo')
      ? ['Falta o título "## Modo de preparo", com um passo por parágrafo.']
      : sections.length > 0
        ? []
        : [
            'Não encontrei os passos: escreva-os logo abaixo de "## Modo de preparo" e use "###", e não "##", para as partes.',
          ]),
    ...(/[<{}]/.test(receita) || receita.includes(BODY_MARKER)
      ? ['Não use os caracteres "<", "{" e "}" no texto.']
      : []),
    ...(receita.includes('(?)')
      ? ['Troque cada "(?)" pela quantidade que a pessoa disser.']
      : []),
    ...(/^\s*(?:import|export)\b/m.test(receita)
      ? ['Nenhuma linha pode começar com "import" ou "export".']
      : []),
  ];
};

/** O que não impede a publicação, mas a pessoa deve conferir ao validar. */
export const getWarnings = async (doc: Doc): Promise<string[]> => {
  const { metadata } = doc;
  const { recipeYield } = await parseRecipe(getDocumentBody(doc.content));

  return [
    ...(metadata.tempo_preparo_min === undefined
      ? ['Sem tempo de preparo.']
      : []),
    ...(metadata.tempo_cozimento_min === undefined
      ? ['Sem tempo de cozimento.']
      : []),
    ...(metadata.rendimento || recipeYield ? [] : ['Sem rendimento.']),
  ];
};

/** As sugestões que a receita ainda não aproveitou. */
export const getOpenSuggestions = async (
  doc: Doc
): Promise<Suggestions | undefined> => {
  const { metadata } = doc;
  if (!metadata.sugestoes) return undefined;

  const { ingredients, recipeYield } = await parseRecipe(
    getDocumentBody(doc.content)
  );
  const { alerta, ingredientes, tempo_cozimento, rendimento } =
    metadata.sugestoes;
  const open: Suggestions = {
    ...(alerta ? { alerta } : {}),
    ...(ingredientes && ingredients.length === 0 ? { ingredientes } : {}),
    ...(tempo_cozimento && metadata.tempo_cozimento_min === undefined
      ? { tempo_cozimento }
      : {}),
    ...(rendimento && !metadata.rendimento && !recipeYield
      ? { rendimento }
      : {}),
  };

  return Object.keys(open).length > 0 ? open : undefined;
};

/** Ordem de conferência: alertas, sem ingredientes, outras sugestões, o resto. */
export const getUrgency = ({ metadata: { sugestoes } }: Doc) => {
  if (sugestoes?.alerta) return 0;
  if (sugestoes?.ingredientes) return 1;
  return sugestoes ? 2 : 3;
};

/** O que falta para a receita ir ao ar. */
export const getPublishProblems = async (doc: Doc): Promise<string[]> => {
  const { metadata } = doc;

  return [
    ...(await getTextProblems(getDocumentBody(doc.content))),
    ...(metadata.descricao ? [] : ['Falta a descrição.']),
    ...(metadata.meta_descricao
      ? []
      : ['Falta a meta_descricao, o resumo que aparece no Google.']),
    ...(metadata.categorias?.length ? [] : ['Falta ao menos uma categoria.']),
    ...(metadata.imagens?.length
      ? []
      : ['Falta ao menos uma foto. Use preparar-envio-de-fotos.']),
  ];
};

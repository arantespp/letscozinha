import type { Doc } from './api';
import { BODY_MARKER, getDocumentBody } from '../src/cms/naturaliDocument';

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
 */
export const getTextProblems = (receita: string): string[] => [
  ...(hasSection(receita, 'Ingredientes')
    ? []
    : ['Falta o título "## Ingredientes", seguido de uma lista com "- ".']),
  ...(hasSection(receita, 'Modo de preparo')
    ? []
    : ['Falta o título "## Modo de preparo", com um passo por parágrafo.']),
  ...(/[<{}]/.test(receita) || receita.includes(BODY_MARKER)
    ? ['Não use os caracteres "<", "{" e "}" no texto.']
    : []),
  ...(/^\s*(?:import|export)\b/m.test(receita)
    ? ['Nenhuma linha pode começar com "import" ou "export".']
    : []),
];

/** O que falta para a receita ir ao ar. */
export const getPublishProblems = (doc: Doc): string[] => {
  const { metadata } = doc;

  return [
    ...getTextProblems(getDocumentBody(doc.content)),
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

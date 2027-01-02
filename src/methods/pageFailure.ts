const REVALIDATE_SECONDS = 3600;

const RECIPE_REVALIDATE_SECONDS = 7 * 24 * 3600;

const RETRY_SECONDS = 60;

const isBuild = () => process.env.NEXT_PHASE === 'phase-production-build';

/**
 * Falha do CMS em `getStaticProps`. No site publicado o erro sobe: o Next.js
 * mantém a última versão boa da página em vez de trocá-la por um 404 ou por
 * uma lista vazia. No build não há versão anterior, então a página sai
 * incompleta e é refeita em um minuto.
 */
const raiseOutsideBuild = (error: unknown) => {
  if (!isBuild()) throw error;
};

/** `revalidate` da página, conforme o resultado das buscas essenciais dela. */
export const getRevalidate = (results: PromiseSettledResult<unknown>[]) => {
  const failure = results.find((result) => result.status === 'rejected');
  if (!failure) return REVALIDATE_SECONDS;

  raiseOutsideBuild(failure.reason);
  return RETRY_SECONDS;
};

/** 404 quando o conteúdo não existe; em falha do CMS, ver acima. */
export const getNotFound = (result: PromiseSettledResult<unknown>) => ({
  notFound: true as const,
  revalidate: getRevalidate([result]),
});

/**
 * `revalidate` da página de receita. Cada geração faz duas buscas no naturali,
 * e `/api/content-changed` já refaz a página quando a receita muda, então a
 * página completa vale sete dias. A incompleta é refeita em uma hora.
 */
export const getRecipeRevalidate = (args: {
  results: PromiseSettledResult<unknown>[];
  isComplete: boolean;
}) =>
  args.isComplete && args.results.every(({ status }) => status === 'fulfilled')
    ? RECIPE_REVALIDATE_SECONDS
    : REVALIDATE_SECONDS;

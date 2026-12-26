const API_URL =
  'https://api.vercel.com/v1/query/web-analytics/visits/aggregate';

/** O projeto do site na Vercel, também usado em `cms-admin/template.yaml` */
const PROJECT_ID = 'prj_RH2u9hhYHheCotJvHRpFbpr21A09';
const TEAM_ID = 'team_dY3d6j8W1e3LEa8T4Ew7h0D3';

const DAYS = 7;
const RECIPES_PATH = '/receitas/';

/**
 * Slugs das receitas com mais visitas nos últimos dias, das maiores às menores,
 * segundo o Vercel Web Analytics. Sem a chave ou em falha responde vazio: a
 * página que os usa não pode deixar de abrir por isso.
 */
export const getMostVisitedRecipeSlugs = async (): Promise<string[]> => {
  const token = process.env.VERCEL_ANALYTICS_TOKEN;
  if (!token) return [];

  const now = Date.now();
  const query = new URLSearchParams({
    projectId: PROJECT_ID,
    teamId: TEAM_ID,
    since: new Date(now - DAYS * 24 * 60 * 60 * 1000).toISOString(),
    until: new Date(now).toISOString(),
    by: 'requestPath',
    filter: `route eq '${RECIPES_PATH}[slug]'`,
    limit: '25',
  });

  try {
    const response = await fetch(`${API_URL}?${query}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      throw new Error(`Vercel Web Analytics respondeu ${response.status}`);
    }
    const { data } = (await response.json()) as {
      data: { requestPath: string | null; pageviews: number }[];
    };

    return data
      .sort((a, b) => b.pageviews - a.pageviews)
      .flatMap(({ requestPath }) =>
        requestPath?.startsWith(RECIPES_PATH)
          ? [requestPath.slice(RECIPES_PATH.length)]
          : []
      );
  } catch (error) {
    console.error('Most visited recipes error:', error);
    return [];
  }
};

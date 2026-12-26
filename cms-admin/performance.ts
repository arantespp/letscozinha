import {
  countEvents,
  countVisits,
  describePeriod,
  getPeriod,
  groupBy,
  type Analytics,
  type Range,
} from './analytics';
import { Refusal, list, unwrap, type Context } from './api';
import { getPublishProblems, getWarnings } from './validation';

export type PerformanceInput = {
  /** Id da ferramenta `consultar-vercel`, fixado em `template.yaml` */
  consulta_id?: string;
  dias?: number;
  limite?: number;
  slug?: string;
};

const RECIPES = '/receitas/';
const EBOOKS = '/ebooks/';

const compare = (current: number, previous?: number) => ({
  total: current,
  ...(previous === undefined
    ? {}
    : {
        periodo_anterior: previous,
        ...(previous > 0
          ? {
              variacao: `${Math.round(((current - previous) / previous) * 100)}%`,
            }
          : {}),
      }),
});

const getTotals = async (analytics: Analytics, range: Range) => {
  const [{ pageviews, visitors }, ebookClicks, buyClicks] = await Promise.all([
    countVisits(analytics, range),
    countEvents(analytics, range, 'clique_ebook'),
    countEvents(analytics, range, 'clique_comprar'),
  ]);
  return { pageviews, visitors, ebookClicks, buyClicks };
};

/** Resumo do site, comparado com o período anterior do mesmo tamanho. */
export const getOverview = async (
  context: Context,
  input: PerformanceInput
) => {
  const analytics = { context, toolId: input.consulta_id };
  const period = getPeriod(input.dias);
  const current = await getTotals(analytics, period);
  const previous =
    period.previous && (await getTotals(analytics, period.previous));
  const [referrers, devices] = await Promise.all([
    groupBy(analytics, {
      dataset: 'visits',
      by: 'referrerHostname',
      range: period,
    }),
    groupBy(analytics, { dataset: 'visits', by: 'deviceType', range: period }),
  ]);

  return {
    ...describePeriod(period),
    visitas: compare(current.pageviews, previous?.pageviews),
    visitantes: compare(current.visitors, previous?.visitors),
    cliques_em_ebooks: compare(current.ebookClicks, previous?.ebookClicks),
    cliques_em_comprar: compare(current.buyClicks, previous?.buyClicks),
    origens: referrers.groups.slice(0, 10).map(({ key, total }) => ({
      site: key || 'direto ou desconhecido',
      visitas: total,
    })),
    aparelhos: devices.groups.map(({ key, total }) => ({
      aparelho: key || 'desconhecido',
      visitas: total,
    })),
  };
};

/** Receitas com mais visitas e o que falta completar em cada uma. */
export const getTopRecipes = async (
  context: Context,
  input: PerformanceInput
) => {
  const { naturali, project_id } = context;
  const analytics = { context, toolId: input.consulta_id };
  const period = getPeriod(input.dias);
  const [visits, clicks, docs] = await Promise.all([
    groupBy(analytics, {
      dataset: 'visits',
      by: 'requestPath',
      range: period,
      where: { route: `${RECIPES}[slug]` },
    }),
    groupBy(analytics, {
      dataset: 'events',
      by: 'eventData/pagina',
      range: period,
      where: { eventName: 'clique_ebook' },
    }),
    list(context, '/receitas'),
  ]);

  const top = visits.groups
    .flatMap(({ key, total }) => {
      const doc = docs.find(
        ({ metadata }) => `${RECIPES}${metadata.slug}` === key
      );
      return doc ? [{ id: doc.id, path: key, total }] : [];
    })
    .slice(0, input.limite ?? 10);

  const receitas = await Promise.all(
    top.map(async ({ id, path, total }) => {
      const doc = await unwrap(
        naturali.documents.getDocument({
          path: { project_id, document_id: id },
        })
      );
      const click = clicks.groups.find(({ key }) => key === path);

      return {
        nome: doc.title,
        slug: doc.metadata.slug,
        visitas: total,
        // Fora das linhas trazidas, a página pode ter cliques: não é zero
        ...(click || clicks.isComplete
          ? { cliques_em_ebooks: click?.total ?? 0 }
          : {}),
        falta_completar: [
          ...(await getPublishProblems(doc)),
          ...(await getWarnings(doc)),
        ],
      };
    })
  );

  return { ...describePeriod(period), receitas };
};

/** Do clique no e-book ao clique em comprar, e de onde os cliques vêm. */
export const getEbooksPerformance = async (
  context: Context,
  input: PerformanceInput
) => {
  const analytics = { context, toolId: input.consulta_id };
  const period = getPeriod(input.dias);
  const ebooks = (await list(context, '/ebooks')).filter(
    ({ metadata }) => !input.slug || metadata.slug === input.slug
  );
  if (input.slug && ebooks.length === 0) {
    throw new Refusal(
      `Não existe e-book com o slug "${input.slug}". Veja listar-ebooks.`
    );
  }

  const groupClicks = (eventName: string, property: string) =>
    groupBy(analytics, {
      dataset: 'events',
      by: `eventData/${property}`,
      range: period,
      where: { eventName, 'eventData/ebook': input.slug },
    });
  const [clicks, buyClicks, visits, pages, placements] = await Promise.all([
    groupClicks('clique_ebook', 'ebook'),
    groupClicks('clique_comprar', 'ebook'),
    groupBy(analytics, {
      dataset: 'visits',
      by: 'requestPath',
      range: period,
      where: { route: `${EBOOKS}[slug]` },
    }),
    groupClicks('clique_ebook', 'pagina'),
    groupClicks('clique_ebook', 'posicao'),
  ]);
  const getTotal = ({ groups }: typeof clicks, key: string) =>
    groups.find((group) => group.key === key)?.total ?? 0;

  return {
    ...describePeriod(period),
    ebooks: ebooks
      .map(({ title, metadata: { slug } }) => ({
        titulo: title,
        slug,
        cliques: getTotal(clicks, slug),
        visitas_na_pagina: getTotal(visits, `${EBOOKS}${slug}`),
        cliques_em_comprar: getTotal(buyClicks, slug),
      }))
      .sort((a, b) => b.cliques - a.cliques),
    paginas_de_origem: pages.groups
      .slice(0, 15)
      .map(({ key, total }) => ({ pagina: key, cliques: total })),
    posicoes: placements.groups.map(({ key, total }) => ({
      posicao: key,
      cliques: total,
    })),
  };
};

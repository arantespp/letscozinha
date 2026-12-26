import { Refusal, type Context } from './api';

/** Antes desta data o site não media visitas nem cliques. */
const MEASURED_SINCE = new Date('2026-12-26T00:00:00-03:00');

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export type Range = { since: Date; until: Date };

export type Period = Range & {
  /** Período anterior do mesmo tamanho, se foi medido inteiro */
  previous?: Range;
  /** Se parte do período pedido é anterior à medição */
  isPartial: boolean;
};

export const getPeriod = (dias = 30, now = new Date()): Period => {
  // A Vercel conta por hora cheia: começar em uma evita contar visitas duas vezes
  const hour = Math.floor(now.getTime() / HOUR_MS) * HOUR_MS;
  const start = new Date(hour - dias * DAY_MS);
  const previousStart = new Date(start.getTime() - dias * DAY_MS);
  const isPartial = start < MEASURED_SINCE;

  return {
    since: isPartial ? MEASURED_SINCE : start,
    until: now,
    isPartial,
    ...(previousStart >= MEASURED_SINCE
      ? {
          previous: {
            since: previousStart,
            until: new Date(start.getTime() - 1),
          },
        }
      : {}),
  };
};

/** Dia em São Paulo (UTC-3). A função roda sem `pt-BR`, só com o formato americano. */
const formatDate = (date: Date) =>
  new Date(date.getTime() - 3 * HOUR_MS)
    .toISOString()
    .slice(0, 10)
    .split('-')
    .reverse()
    .join('/');

export const describePeriod = ({
  since,
  until,
  previous,
  isPartial,
}: Period) => ({
  periodo: { de: formatDate(since), ate: formatDate(until) },
  ...(isPartial
    ? {
        aviso: `O site só mede visitas e cliques desde ${formatDate(MEASURED_SINCE)}: os números cobrem menos dias do que o pedido.`,
      }
    : previous
      ? {}
      : { aviso: 'Ainda não há um período anterior completo para comparar.' }),
});

/** Valor de texto em um filtro OData. */
const quote = (value: string) => `'${value.replace(/'/g, "''")}'`;

/** Condições que precisam valer juntas, como `{ eventName: 'clique_ebook' }`. */
type Where = Record<string, string | undefined>;

const toFilter = (where: Where) =>
  Object.entries(where)
    .flatMap(([key, value]) =>
      value === undefined ? [] : [`${key} eq ${quote(value)}`]
    )
    .join(' and ');

type Dataset = 'visits' | 'events';

export type Analytics = { context: Context; toolId?: string };

/**
 * Consulta o Vercel Web Analytics pela ferramenta `consultar-vercel`, que
 * guarda a chave: a função não tem rede própria nem a vê.
 */
const query = async <T>(
  { context, toolId }: Analytics,
  input: Record<string, string | number>
): Promise<T> => {
  if (!toolId) throw new Error('Falta consulta_id em preset_parameters.');

  const { data, error } = await context.naturali.tools.callTool({
    path: { project_id: context.project_id, tool_id: toolId },
    body: { input },
  });
  if (error || !data) {
    console.error('Vercel Web Analytics', error?.error);
    throw new Refusal(
      'A Vercel não entregou os números do site. Tente de novo em alguns minutos; se continuar, avise quem cuida do site, porque a chave de acesso pode ter vencido.'
    );
  }
  return (data as { data: T }).data;
};

const getRangeInput = ({ since, until }: Range, where: Where) => {
  const filter = toFilter(where);
  return {
    since: since.toISOString(),
    until: until.toISOString(),
    ...(filter ? { filter } : {}),
  };
};

type Row = Record<string, string | number | null>;

/**
 * Total do período. Vem do agrupado por ambiente, que só tem o de produção: o
 * endpoint `count` arredonda as datas para dias inteiros e perde o dia de hoje.
 */
const getTotalRow = async (
  analytics: Analytics,
  args: { dataset: Dataset; range: Range; where?: Where }
): Promise<Row> => {
  const [row] = await query<Row[]>(analytics, {
    conjunto: args.dataset,
    by: 'environment',
    ...getRangeInput(args.range, args.where ?? {}),
  });
  return row ?? {};
};

export const countVisits = async (analytics: Analytics, range: Range) => {
  const row = await getTotalRow(analytics, { dataset: 'visits', range });
  return {
    pageviews: Number(row.pageviews ?? 0),
    visitors: Number(row.visitors ?? 0),
  };
};

export const countEvents = async (
  analytics: Analytics,
  range: Range,
  eventName: string
) => {
  const row = await getTotalRow(analytics, {
    dataset: 'events',
    range,
    where: { eventName },
  });
  return Number(row.count ?? 0);
};

/** Nome que a Vercel dá à soma do que passou do limite de linhas */
const OTHERS = 'Others';

export type Group = { key: string; total: number };

/**
 * Visitas ou cliques agrupados por uma dimensão, dos maiores aos menores.
 * `isComplete` é falso quando há valores fora das linhas trazidas.
 */
export const groupBy = async (
  analytics: Analytics,
  args: {
    dataset: Dataset;
    by: string;
    range: Range;
    where?: Where;
  }
): Promise<{ groups: Group[]; isComplete: boolean }> => {
  // `eventData/pagina` volta na coluna `eventData`
  const column = args.by.split('/')[0];
  const rows = await query<Row[]>(analytics, {
    conjunto: args.dataset,
    by: args.by,
    limit: 100,
    ...getRangeInput(args.range, args.where ?? {}),
  });
  const groups = rows.map((row) => ({
    key: String(row[column] ?? ''),
    total: Number(row[args.dataset === 'visits' ? 'pageviews' : 'count'] ?? 0),
  }));

  return {
    groups: groups
      .filter(({ key }) => key !== OTHERS)
      .sort((a, b) => b.total - a.total),
    isComplete: !groups.some(({ key }) => key === OTHERS),
  };
};

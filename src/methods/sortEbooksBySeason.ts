type Season = {
  slug: string;
  /** Mês e dia (MM-DD), inclusive, em que o e-book faz sentido */
  from: string;
  to: string;
};

const SEASONS: Season[] = [
  { slug: 'sobremesas-de-natal', from: '11-01', to: '12-25' },
  { slug: 'receitas-de-festa-junina', from: '05-15', to: '07-31' },
  { slug: 'receitas-de-inverno', from: '05-15', to: '08-31' },
];

const monthDay = new Intl.DateTimeFormat('en-CA', {
  month: '2-digit',
  day: '2-digit',
  timeZone: 'America/Sao_Paulo',
});

/**
 * Põe os e-books da época no início e os de outra época no fim. Os demais
 * mantêm a ordem recebida.
 */
export const sortEbooksBySeason = <T extends { slug: string }>(
  ebooks: T[],
  date: Date
): T[] => {
  const parts = monthDay.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  const today = `${get('month')}-${get('day')}`;

  const rank = ({ slug }: T) => {
    const season = SEASONS.find((item) => item.slug === slug);
    if (!season) return 1;
    return season.from <= today && today <= season.to ? 0 : 2;
  };

  return [...ebooks].sort((a, b) => rank(a) - rank(b));
};

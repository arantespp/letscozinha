/** Tempos em minutos; zero no cozimento é uma receita que não vai ao fogo. */
export type RecipeTimes = {
  tempo_preparo_min?: number;
  tempo_cozimento_min?: number;
};

const split = (minutes: number) => ({
  hours: Math.floor(minutes / 60),
  rest: minutes % 60,
});

/** Ex.: 80 → "1 h 20 min" */
export const formatMinutes = (minutes: number) => {
  const { hours, rest } = split(minutes);
  return [hours > 0 && `${hours} h`, rest > 0 && `${rest} min`]
    .filter(Boolean)
    .join(' ');
};

/** Duração ISO 8601, que o schema.org pede. Ex.: 80 → "PT1H20M" */
export const toIsoDuration = (minutes: number) => {
  const { hours, rest } = split(minutes);
  return `PT${hours > 0 ? `${hours}H` : ''}${rest > 0 ? `${rest}M` : ''}`;
};

/** Total de minutos; sem um dos tempos, não há como saber. */
export const getTotalMinutes = (times: RecipeTimes) =>
  times.tempo_preparo_min === undefined ||
  times.tempo_cozimento_min === undefined
    ? undefined
    : times.tempo_preparo_min + times.tempo_cozimento_min;

/** Os tempos para exibição, só os informados. */
export const getTimeLabels = (times: RecipeTimes) => [
  ...(times.tempo_preparo_min
    ? [`Preparo: ${formatMinutes(times.tempo_preparo_min)}`]
    : []),
  ...(times.tempo_cozimento_min
    ? [`Cozimento: ${formatMinutes(times.tempo_cozimento_min)}`]
    : []),
];

/** Número da página em `?page`: 1 quando ausente, null quando inválido. */
export const parsePage = (value?: string | string[]) => {
  if (value === undefined) return 1;
  if (typeof value !== 'string' || !/^[1-9]\d{0,5}$/.test(value)) return null;

  return Number(value);
};

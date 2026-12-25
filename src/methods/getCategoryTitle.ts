/** Título com a quantidade de receitas: "Acompanhamentos: 6 receitas". */
export const getCategoryTitle = (args: { nome: string; count: number }) => {
  const nome = args.nome.trim();
  if (args.count === 0) return nome;

  return `${nome}: ${args.count} ${args.count === 1 ? 'receita' : 'receitas'}`;
};

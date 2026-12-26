/**
 * Interpretação da busca de receitas. A busca por significado aproxima "sem
 * carne" de "carne", então restrições e intenções são tratadas aqui, fora dela.
 */

export const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const words = (text: string) =>
  normalize(text)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

type Intent = {
  id: string;
  pattern: RegExp;
  /** A receita atende à intenção com qualquer uma destas categorias */
  categorias: string[];
  /** O que ordenar quando a busca só tem intenções */
  query: string;
};

const INTENTS: Intent[] = [
  {
    id: 'refeicao',
    pattern: /\b(almocos?|jantar(es)?|jantas?)\b/g,
    categorias: [
      'receitas-salgadas',
      'prato-principal',
      'carnes-frango-peixe',
      'frango',
      'massas',
      'risotos',
      'caldos-cremes',
      'tortas-e-quiches',
      'vegetarianas-veganas',
      'saladas',
      'omelete',
      'pizza',
    ],
    query: 'prato principal salgado',
  },
  {
    id: 'leve',
    pattern: /\b(leves?|lights?|saudavel|saudaveis)\b/g,
    categorias: [
      'receitas-saudaveis',
      'lanches-e-docinhos-saudaveis',
      'vegetarianas-veganas',
      'saladas',
    ],
    query: 'legumes e verduras',
  },
  {
    id: 'frio',
    pattern:
      /\b(((dias?|noites?|tempo|clima)( de| mais)? )(frio|frios|fria|frias)|inverno)\b/g,
    categorias: ['caldos-cremes', 'risotos', 'massas'],
    query: 'sopa, caldo e creme quente',
  },
];

type Restriction = {
  term: string;
  /** Palavras que indicam o ingrediente no texto da receita */
  mentions: string[];
  /**
   * Alergia, intolerância ou dieta: não basta o texto não citar o ingrediente,
   * a receita precisa declarar que não o tem.
   */
  declared: boolean;
  categoria?: string;
};

const MEATS =
  'carne frango galinha peru chester pato peixe atum salmao bacalhau sardinha tilapia camarao kani bacon linguica salsicha presunto calabresa salame mortadela pepperoni paio porco pernil costela costelinha lombo picanha alcatra patinho acem mignon musculo cupim bife coxa sobrecoxa'.split(
    ' '
  );

const DECLARED_TERMS = new Set(
  'gluten lactose leite ovo acucar trigo soja amendoim castanha noz amendoa camarao peixe'.split(
    ' '
  )
);

const VEGAN: Restriction = { term: 'vegano', mentions: MEATS, declared: true };

const singular = (word: string) =>
  word === 'nozes' ? 'noz' : word.replace(/s$/, '');

const toRestriction = (word: string): Restriction => {
  const term = singular(word);
  if (term === 'carne') return { term, mentions: MEATS, declared: false };
  if (term === 'gluten') {
    return {
      term,
      mentions: ['trigo'],
      declared: true,
      categoria: 'sem-gluten',
    };
  }

  const declared = DECLARED_TERMS.has(term);
  return { term, mentions: declared ? [] : [term], declared };
};

const isKnownTerm = (word: string) =>
  singular(word) === 'carne' ||
  DECLARED_TERMS.has(singular(word)) ||
  MEATS.includes(singular(word));

const WITHOUT =
  /\bsem (?:(?:adicao|adicionar|uso|usar|nenhum|nenhuma|de|o|a) )*([a-z0-9]{3,})((?: (?:e|ou|nem) (?!sem )[a-z0-9]+)*)/g;

/** Palavras que não dizem qual receita a pessoa procura */
const FILLERS = new Set(
  'a as o os e ou um uma de da do das dos com em no na nos nas para pra por que algo comida comidas receita receitas prato pratos ideia ideias opcao opcoes'.split(
    ' '
  )
);

export type ParsedSearch = {
  /** O que sobra da busca sem intenções e restrições; vazio se nada sobra */
  text: string;
  intents: Intent[];
  restrictions: Restriction[];
};

export const parseSearch = (search: string): ParsedSearch => {
  const restrictions = new Map<string, Restriction>();
  const restrict = (restriction: Restriction) =>
    restrictions.set(restriction.term, restriction);

  let text = words(search)
    .join(' ')
    .replace(WITHOUT, (_match, first: string, others: string) => {
      restrict(toRestriction(first));

      // "sem ovo e leite" restringe os dois; "sem ovo e rápido", só o primeiro
      const [known, unknown] = others
        .split(/ (?:e|ou|nem) /)
        .filter(Boolean)
        .reduce<[string[], string[]]>(
          ([yes, no], word) =>
            isKnownTerm(word) ? [[...yes, word], no] : [yes, [...no, word]],
          [[], []]
        );
      known.forEach((word) => restrict(toRestriction(word)));

      return ` ${unknown.join(' ')} `;
    })
    .replace(/\bvegetarian[ao]s?\b/g, () => {
      restrict(toRestriction('carne'));
      return ' ';
    })
    .replace(/\bvegan[ao]s?\b/g, () => {
      restrict(VEGAN);
      return ' ';
    });

  const intents = INTENTS.filter(({ pattern }) => {
    const rest = text.replace(pattern, ' ');
    const found = rest !== text;
    text = rest;
    return found;
  });

  const interpreted = intents.length > 0 || restrictions.size > 0;
  text = words(text)
    .filter((word) => !interpreted || !FILLERS.has(word))
    .join(' ');

  // Quem pede "sem carne" ou "vegetariano" quer uma refeição, não um bolo
  if (intents.length === 0 && restrictions.has('carne')) {
    intents.push(...INTENTS.filter(({ id }) => id === 'refeicao'));
  }

  return {
    text,
    intents,
    restrictions: [...restrictions.values()],
  };
};

export const matchesIntents = (args: {
  intents: Intent[];
  categorias: string[];
}) =>
  args.intents.every((intent) =>
    intent.categorias.some((slug) => args.categorias.includes(slug))
  );

export type SearchableRecipe = {
  title: string;
  /** Palavras-chave e descrição */
  resumo: string;
  categorias: string[];
  content: string;
};

/**
 * "sem leite e ovo" nega os dois; "sem leite, com ovo", só o leite. Por isso só
 * conectivos podem ficar entre "sem" e o ingrediente.
 */
const without = (term: string) =>
  new RegExp(
    `\\bsem (?:(?:adicao|adicionar|uso|usar|nenhum|nenhuma|de) )*(?:[a-z0-9]+ (?:e|ou|nem) (?:de )?)?${term}s?\\b`,
    'g'
  );

export const meetsRestrictions = (args: {
  restrictions: Restriction[];
  recipe: SearchableRecipe;
}) => {
  const { title, resumo, categorias, content } = args.recipe;
  const summary = words(`${title} ${resumo}`).join(' ');
  const everything = words(
    `${title} ${resumo} ${categorias.join(' ')} ${content}`
  ).join(' ');

  return args.restrictions.every(({ term, mentions, declared, categoria }) => {
    // Nome e categoria bastam: o texto pode citar o ingrediente para comparar
    if (
      without(term).test(words(title).join(' ')) ||
      (categoria && categorias.includes(categoria))
    ) {
      return true;
    }

    const declares =
      term === 'vegano'
        ? /\bvegan[ao]s?\b/.test(summary)
        : without(term).test(summary);
    if (declared && !declares) return false;

    return mentions.every(
      (mention) =>
        !new RegExp(`\\b${mention}s?\\b`).test(
          everything.replace(without(mention), ' ')
        )
    );
  });
};

/** Abaixo disto o naturali só achou o menos diferente, não algo parecido */
const MIN_SIMILARITY = 0.2;

/** Fração da nota do melhor resultado que os demais precisam alcançar */
const MIN_RELATIVE_SIMILARITY = 0.6;

export const dropDissimilar = <T extends { similarity_score: number }>(
  results: T[]
) => {
  const best = Math.max(0, ...results.map((item) => item.similarity_score));
  const min = Math.max(MIN_SIMILARITY, best * MIN_RELATIVE_SIMILARITY);

  return results.filter((item) => item.similarity_score >= min);
};

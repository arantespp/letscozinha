import type { Person } from 'schema-dts';
import { getImageSchema } from './getImageSchema';
import { getUrl } from './getUrl';
import { SOCIAL_PROFILES } from 'src/constants';
import { getLetsCozinhaLets } from 'src/cms/singleTypes';

export async function getLetsSchema(): Promise<Person> {
  const { letsCozinhaLets } = await getLetsCozinhaLets();

  return {
    '@type': 'Person',
    '@id': getUrl('/conheca-a-lets#lets'),
    name: letsCozinhaLets.nome,
    url: getUrl('/conheca-a-lets'),
    description: letsCozinhaLets.resumo,
    ...(letsCozinhaLets.imagem
      ? { image: getImageSchema(letsCozinhaLets.imagem) }
      : {}),
    sameAs: SOCIAL_PROFILES,
  };
}

import { convertXML } from 'simple-xml-to-json';
import { BASE_URL } from '../src/constants';

console.info(
  'This script will submit the published sitemap to indexnow.org, which is a service that helps you get your website indexed faster.'
);

const INDEX_NOW_API_KEY = '65f212fb83c04d6ea83d1d4eaee7c104';

/**
 * The sitemap is rendered on request, so it only exists on the published site.
 */
const getUrlList = async (): Promise<string[]> => {
  const response = await fetch(`${BASE_URL}/sitemap.xml`);

  if (!response.ok) {
    throw new Error(`Failed to load the sitemap: ${response.status}`);
  }

  const json = convertXML(await response.text());

  return json.urlset.children.map((c: any) => c.url.children[0].loc.content);
};

/**
 * https://www.bing.com/indexnow/getstarted
 */
const submitToIndexNow = async (urlList: string[]) =>
  await fetch('https://api.indexnow.org/IndexNow', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
    body: JSON.stringify({
      host: 'www.letscozinha.com.br',
      key: INDEX_NOW_API_KEY,
      keyLocation: `https://www.letscozinha.com.br/${INDEX_NOW_API_KEY}.txt`,
      urlList,
    }),
  }).then((res) => {
    console.log(`Status: ${res.status}`);
    return res.text();
  });

getUrlList().then(submitToIndexNow).then(console.log);

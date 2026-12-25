import type { GetServerSideProps } from 'next';
import { getAllCategories } from 'src/cms/categories';
import { getAllEbooks } from 'src/cms/ebooks';
import { getAllSimplifiedRecipes } from 'src/cms/recipes';
import { getSitemap } from 'src/methods/getSitemap';
import { setCdnCache, setUnavailable } from 'src/methods/httpCache';

export default function Sitemap() {
  return null;
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  try {
    const [{ allSimplifiedRecipes }, { allCategories }, { allEbooks }] =
      await Promise.all([
        getAllSimplifiedRecipes(),
        getAllCategories(),
        getAllEbooks(),
      ]);

    const sitemap = getSitemap({
      recipes: allSimplifiedRecipes,
      categories: allCategories,
      ebooks: allEbooks,
    });

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    setCdnCache(res);
    res.end(sitemap);
  } catch (error) {
    // Um sitemap parcial diria aos buscadores que as receitas sumiram
    console.error('Erro ao gerar o sitemap:', error);
    setUnavailable(res);
    res.end('Sitemap indisponível');
  }

  return { props: {} };
};

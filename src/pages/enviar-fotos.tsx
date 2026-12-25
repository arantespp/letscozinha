import * as React from 'react';
import Head from 'next/head';
import { Content } from 'src/components/Content';
import { PhotoUploader } from 'src/components/PhotoUploader';
import { getPageTitle } from 'src/methods/getPageTitle';
import { parseUploadHash } from 'src/methods/photoUpload';

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};

/** Página do admin, aberta pelo link que o MCP cria para uma receita. */
export default function SendPhotosPage() {
  const hash = React.useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => null
  );
  const upload = hash === null ? null : parseUploadHash(hash);

  return (
    <>
      <Head>
        <title>{getPageTitle('Enviar fotos')}</title>
        <meta name="robots" content="noindex" />
        <meta name="referrer" content="no-referrer" />
      </Head>
      <Content
        title="Enviar fotos da receita"
        description="A primeira foto é a capa. Cada link vale por 15 minutos."
        className="container py-lg px-sm md:px-0"
      >
        {upload && <PhotoUploader key={hash} {...upload} />}
        {hash !== null && !upload && (
          <p>Link incompleto. Peça um novo na conversa.</p>
        )}
      </Content>
    </>
  );
}

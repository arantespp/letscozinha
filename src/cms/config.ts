export const CMS_URL = process.env.CMS_URL;

export const CMS_TOKEN = process.env.CMS_TOKEN;

export const API_MAX_LIMIT = 100;

const CMS_FETCH_MAX_ATTEMPTS = 4;

const CMS_FETCH_BACKOFF_MS = 1000;

/**
 * Fetch autenticado ao CMS com retry e backoff exponencial (1s, 2s, 4s).
 *
 * O CMS ocasionalmente recusa conexões sob carga (UND_ERR_CONNECT_TIMEOUT),
 * e uma única falha durante o build derruba o deploy inteiro. O retry torna
 * builds e revalidações resilientes a falhas transitórias de rede.
 */
const requestCms = async (url: string): Promise<unknown> => {
  let lastError: unknown;

  for (let attempt = 1; attempt <= CMS_FETCH_MAX_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${CMS_TOKEN}`,
        },
      });

      if (!response.ok) {
        throw new Error(`CMS request failed (${response.status}): ${url}`);
      }

      return await response.json();
    } catch (error) {
      lastError = error;

      if (attempt < CMS_FETCH_MAX_ATTEMPTS) {
        await new Promise((resolve) =>
          setTimeout(resolve, CMS_FETCH_BACKOFF_MS * 2 ** (attempt - 1))
        );
      }
    }
  }

  throw lastError;
};

const requests = new Map<string, Promise<unknown>>();

/**
 * Leitura do CMS, compartilhada entre quem pede a mesma URL.
 *
 * Pedidos simultâneos usam a mesma requisição. Durante o build a resposta vale
 * até o fim: a lateral pede as mesmas ~40 URLs em cada página. Fora do build
 * nada é guardado, para a revalidação sempre ler o conteúdo atual.
 */
export const cmsFetch = <T>(url: string): Promise<T> => {
  const current = requests.get(url);

  if (current) {
    return current as Promise<T>;
  }

  const forget = () => {
    requests.delete(url);
  };

  const request = requestCms(url);

  requests.set(url, request);
  request.then(
    process.env.NEXT_PHASE === 'phase-production-build' ? undefined : forget,
    forget
  );

  return request as Promise<T>;
};

/** O que a imagem usa da API do naturali, a única rede que ela alcança. */

/** Credencial que o naturali entrega a cada execução. */
export type Access = { base_url: string; token: string; project_id: string };

export type Api = {
  downloadFile: (fileId: string) => Promise<Buffer>;
  callTool: (
    toolId: string,
    input: Record<string, unknown>
  ) => Promise<unknown>;
  uploadFile: (args: {
    prefix: string;
    filename: string;
    content: Uint8Array;
  }) => Promise<{ id: string }>;
};

export const createApi = ({ base_url, token, project_id }: Access): Api => {
  const request = async (path: string, init: RequestInit = {}) => {
    const response = await fetch(
      `${base_url}/v1/projects/${project_id}${path}`,
      {
        ...init,
        headers: { ...init.headers, Authorization: `Bearer ${token}` },
      }
    );
    if (!response.ok) {
      // O caminho e a resposta dizem o que falhou; a credencial nunca vai ao erro
      const text = (await response.text()).slice(0, 500);
      throw new Error(`naturali ${response.status} em ${path}: ${text}`);
    }
    return response;
  };

  return {
    downloadFile: async (fileId) =>
      Buffer.from(
        await (await request(`/files/${fileId}/download`)).arrayBuffer()
      ),
    callTool: async (toolId, input) =>
      (
        await request(`/tools/${toolId}/call`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ input }),
        })
      ).json(),
    uploadFile: async ({ prefix, filename, content }) => {
      const body = new FormData();
      body.set('prefix', prefix);
      body.set(
        'file',
        new File([Uint8Array.from(content)], filename, {
          type: 'application/pdf',
        })
      );
      // Em bytes, e não como stream: a API exige o tamanho do corpo
      const form = new Response(body);
      const response = await request('/files/upload', {
        method: 'POST',
        headers: { 'Content-Type': form.headers.get('Content-Type')! },
        body: await form.arrayBuffer(),
      });
      return (await response.json()) as { id: string };
    },
  };
};

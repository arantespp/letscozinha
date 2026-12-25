import * as React from 'react';
import {
  MAX_PHOTO_BYTES,
  getUploadUrl,
  type PhotoUpload,
} from 'src/methods/photoUpload';

const MAX_SIDE = 1600;

/** Reduz a foto para JPEG até caber no limite do envio. */
const toJpeg = async (file: File): Promise<Blob> => {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');

  for (const side of [MAX_SIDE, 1200, 900]) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas
      .getContext('2d')!
      .drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    for (const quality of [0.85, 0.7]) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', quality)
      );
      if (blob && blob.size <= MAX_PHOTO_BYTES) return blob;
    }
  }

  throw new Error('A foto é grande demais.');
};

type Item = { name: string; status: 'enviando' | 'enviada' | 'falhou' };

const statusClass = {
  enviando: 'text-text-light',
  enviada: 'text-text-success',
  falhou: 'text-text-error',
};

/**
 * Campo de envio de fotos de uma receita. Cada foto usa um token do link; o
 * de uma foto que falhou volta a ficar disponível.
 */
export function PhotoUploader({ projectId, tokens }: PhotoUpload) {
  const available = React.useRef([...tokens]);
  const [items, setItems] = React.useState<Item[]>([]);
  const [isSending, setIsSending] = React.useState(false);

  const sent = items.filter(({ status }) => status === 'enviada').length;
  const remaining = tokens.length - sent;

  const send = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const files = [...(input.files ?? [])].slice(0, available.current.length);
    if (files.length === 0) return;

    setIsSending(true);

    for (const file of files) {
      const token = available.current.shift()!;
      const setStatus = (status: Item['status']) =>
        setItems((previous) => [
          ...previous.filter(({ name }) => name !== file.name),
          { name: file.name, status },
        ]);

      setStatus('enviando');
      try {
        const response = await fetch(getUploadUrl(projectId, token), {
          method: 'PUT',
          headers: { 'Content-Type': 'image/jpeg' },
          body: await toJpeg(file),
        });
        if (!response.ok) throw new Error(`Envio recusado: ${response.status}`);
        setStatus('enviada');
      } catch (error) {
        console.error(error);
        available.current.unshift(token);
        setStatus('falhou');
      }
    }

    input.value = '';
    setIsSending(false);
  };

  return (
    <div className="flex flex-col gap-md">
      {remaining > 0 && (
        <label className="flex items-center justify-center min-h-[44px] p-md rounded bg-primary text-text-dark text-lg font-semibold cursor-pointer focus-within:outline-4 focus-within:outline-secondary">
          {isSending ? 'Enviando...' : 'Escolher fotos'}
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={isSending}
            onChange={send}
            className="sr-only"
          />
        </label>
      )}

      <p className="mb-0 text-text-light">
        {remaining > 0
          ? `Este link ainda aceita ${remaining} ${remaining === 1 ? 'foto' : 'fotos'}.`
          : 'Este link já recebeu todas as fotos que aceita.'}
      </p>

      <ul role="status" className="mb-0 list-none">
        {items.map(({ name, status }) => (
          <li key={name} className="break-words">
            {name}:{' '}
            <span className={statusClass[status]}>
              {status === 'falhou' ? 'falhou, tente de novo' : status}
            </span>
          </li>
        ))}
      </ul>

      {sent > 0 && !isSending && (
        <p className="mb-0 font-medium">
          Pronto! Volte à conversa e diga que as fotos foram enviadas.
        </p>
      )}
    </div>
  );
}

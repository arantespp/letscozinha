import * as React from 'react';

const subscribe = () => () => {};
const isSupported = () => 'wakeLock' in navigator;
// No servidor, supõe o suporte: quase todo navegador tem, e o botão não pula
const isSupportedOnServer = () => true;

/**
 * Botão que impede a tela de apagar durante o preparo. Não aparece em
 * navegadores sem a Screen Wake Lock API.
 */
export function KeepScreenOn() {
  const supported = React.useSyncExternalStore(
    subscribe,
    isSupported,
    isSupportedOnServer
  );
  const [isOn, setIsOn] = React.useState(false);

  React.useEffect(() => {
    if (!isOn) return;

    let lock: WakeLockSentinel | null = null;
    let isCancelled = false;

    const request = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const sentinel = await navigator.wakeLock.request('screen');
        if (isCancelled) void sentinel.release();
        else lock = sentinel;
      } catch {
        // Recusado pelo aparelho (ex.: economia de bateria)
        if (!isCancelled) setIsOn(false);
      }
    };

    void request();
    // O navegador solta a trava quando a aba deixa de estar visível
    document.addEventListener('visibilitychange', request);

    return () => {
      isCancelled = true;
      document.removeEventListener('visibilitychange', request);
      void lock?.release();
    };
  }, [isOn]);

  if (!supported) return null;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      onClick={() => setIsOn((value) => !value)}
      className="inline-flex min-h-[44px] items-center gap-3 text-sm font-medium cursor-pointer"
    >
      <span
        aria-hidden="true"
        className={`flex h-6 w-10 items-center rounded-full p-1 transition-colors ${isOn ? 'bg-accent' : 'bg-gray-400'}`}
      >
        <span
          className={`size-4 rounded-full bg-white transition-transform ${isOn ? 'translate-x-4' : ''}`}
        />
      </span>
      Manter a tela ligada
    </button>
  );
}

import { useEffect, useState } from 'react';

import { ApiError } from '@/api/client';
import {
  getMinecraftLinkCodeStatus,
  type MinecraftLinkCodeStatusValue,
} from '@/api/minecraft-link';

const POLLING_INTERVAL = 3000; //3秒間隔

type LinkStatusState = {
  codeId: string;
  status: MinecraftLinkCodeStatusValue;
  error: string | null;
};

//ポーリングを停止する必要のあるエラーかの判定
function isFatalError(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;

  return (
    error.status >= 400 &&
    error.status < 500 &&
    error.status !== 408 &&
    error.status !== 429
  );
}

export function useMinecraftLinkStatus(codeId: string | null) {
  const [state, setState] = useState<LinkStatusState | null>(null);

  useEffect(() => {
    if (!codeId) return;
    const currentCodeId: string = codeId;

    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let controller: AbortController | undefined;

    async function poll(): Promise<void> {
      if (!active) return;

      controller = new AbortController();

      try {
        const result = await getMinecraftLinkCodeStatus(
          currentCodeId,
          controller.signal,
        );

        if (!active) return;

        setState({
          codeId: currentCodeId,
          status: result.status,
          error: null,
        });

        if (result.status !== 'pending') return;
      } catch (cause) {
        if (!active) return;

        if (cause instanceof DOMException && cause.name === 'AbortError') {
          return;
        }

        if (isFatalError(cause)) {
          setState({
            codeId: currentCodeId,
            status: 'pending',
            error:
              'Minecraft連携状態を取得できません。ページを再読み込みしてください。',
          });
          return;
        }
      }

      if (active) {
        timer = setTimeout(() => {
          void poll();
        }, POLLING_INTERVAL);
      }
    }
    //ポーリング開始
    void poll();

    return () => {
      active = false;
      if (timer !== undefined) clearTimeout(timer);
      controller?.abort();
    };
  }, [codeId]);

  if (!codeId) {
    return { status: null, error: null };
  }

  if (state?.codeId !== codeId) {
    return { status: 'pending' as const, error: null };
  }

  return {
    status: state.status,
    error: state.error,
  };
}

import { useEffect, useState } from 'react';

import { ApiError } from '@/api/client';
import { getLatestBuildJob } from '@/api/build-jobs';
import type { BuildJobOverview } from '@/domain/models';

const POLLING_INTERVAL = 3000;

type BuildJobStatusState = {
  overview: BuildJobOverview | null;
  error: string | null;
};

function isFatalError(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;

  return (
    error.status >= 400 &&
    error.status < 500 &&
    error.status !== 408 &&
    error.status !== 429
  );
}

export function useBuildJobStatus() {
  const [state, setState] = useState<BuildJobStatusState>({
    overview: null,
    error: null,
  });

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let controller: AbortController | undefined;

    async function poll(): Promise<void> {
      if (!active) return;

      controller = new AbortController();

      try {
        const result = await getLatestBuildJob(controller.signal);

        if (!active) return;

        setState({
          overview: result,
          error: null,
        });

        // jobがない場合、またはterminal状態なら停止
        if (
          result.job === null ||
          result.job.status === 'completed' ||
          result.job.status === 'failed'
        ) {
          return;
        }
      } catch (cause) {
        if (!active) return;

        if (cause instanceof DOMException && cause.name === 'AbortError') {
          return;
        }

        if (isFatalError(cause)) {
          setState({
            overview: null,
            error: '建築状態を取得できません。ページを再読み込みしてください。',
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

    void poll();

    return () => {
      active = false;

      if (timer !== undefined) {
        clearTimeout(timer);
      }

      controller?.abort();
    };
  }, []);

  return state;
}

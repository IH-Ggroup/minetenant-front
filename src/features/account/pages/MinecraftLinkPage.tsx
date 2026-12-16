import { useEffect, useState } from 'react';

import { paths } from '@/app/paths';
import {
  getMinecraftLinkCodeStatus,
  issueMinecraftLinkCode,
} from '@/api/minecraft-link';
import type { MinecraftLinkCodeIssued } from '@/domain/models';
import { ButtonLink } from '@/shared/ui/Button';
import { PageHeader } from '@/shared/ui/PageHeader';

import { MinecraftLinkPanel } from '../components/MinecraftLinkPanel';
import type { MinecraftLinkStatus } from '../components/MinecraftLinkPanel';

const POLLING_INTERVAL = 3000;

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;

  return 'Minecraft連携に失敗しました。時間をおいて再度お試しください。';
}

export function MinecraftLinkPage() {
  const [status, setStatus] = useState<MinecraftLinkStatus>('not_started');
  const [issuedCode, setIssuedCode] = useState<MinecraftLinkCodeIssued | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pollPaused, setPollPaused] = useState(false);

  async function startLink(): Promise<void> {
    setLoading(true);
    setError(null);

    try {
      const result = await issueMinecraftLinkCode();

      setIssuedCode(result);
      setStatus('waiting');
      setPollPaused(false);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (status !== 'waiting' || !issuedCode || pollPaused) {
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function checkStatus(): Promise<void> {
      try {
        const result = await getMinecraftLinkCodeStatus(issuedCode!.codeId);

        if (cancelled) return;

        setError(null);

        if (result.status === 'linked') {
          setStatus('completed');
          return;
        }

        if (result.status === 'expired') {
          setStatus('expired');
          return;
        }

        timer = setTimeout(checkStatus, POLLING_INTERVAL);
      } catch (cause) {
        if (cancelled) return;

        setError(errorMessage(cause));
        setPollPaused(true);
      }
    }

    timer = setTimeout(checkStatus, POLLING_INTERVAL);

    return () => {
      cancelled = true;

      if (timer !== undefined) {
        clearTimeout(timer);
      }
    };
  }, [status, issuedCode, pollPaused]);

  async function retryStatus(): Promise<void> {
    if (!issuedCode) return;

    setLoading(true);
    setError(null);
    setPollPaused(true);

    try {
      const result = await getMinecraftLinkCodeStatus(issuedCode.codeId);

      if (result.status === 'linked') {
        setStatus('completed');
      } else if (result.status === 'expired') {
        setStatus('expired');
      } else {
        setPollPaused(false);
      }
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-stack">
      <PageHeader title="Minecraft連携" />

      <MinecraftLinkPanel
        status={status}
        code={issuedCode?.code}
        expiresAt={issuedCode?.expiresAt}
        loading={loading}
        error={error}
        onStart={startLink}
        onRetry={retryStatus}
      />

      <div className="review-actions">
        <ButtonLink to={paths.myPage} variant="secondary">
          マイページに戻る
        </ButtonLink>
      </div>
    </div>
  );
}

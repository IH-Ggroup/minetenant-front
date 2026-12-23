import { useRef, useState } from 'react';

import { paths } from '@/app/paths';
import { issueMinecraftLinkCode } from '@/api/minecraft-link';
import type { MinecraftLinkCodeIssued } from '@/domain/models';
import { ButtonLink } from '@/shared/ui/Button';
import { PageHeader } from '@/shared/ui/PageHeader';
import { useMinecraftLinkStatus } from '@/features/account/hooks/useMinecraftLinkStatus';
import { MinecraftLinkPanel } from '@/features/account/components/MinecraftLinkPanel';

function errorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const status = error.status;

    switch (status) {
      case 401:
        return 'ログイン状態を確認してください。再度ログインしてください。';

      case 419:
        return 'セッションの有効期限が切れています。ページを再読み込みしてください。';

      case 422:
        return '連携コードを発行できませんでした。リクエストを確認してください。';

      case 409:
        return 'Minecraftアカウントはすでに連携されています。';

      default:
        return 'Minecraft連携に失敗しました。時間をおいて再度お試しください。';
    }
  }

  return 'Minecraft連携に失敗しました。時間をおいて再度お試しください。';
}

export function MinecraftLinkPage() {
  const [issuedCode, setIssuedCode] = useState<MinecraftLinkCodeIssued | null>(
    null,
  );
  const linkStatus = useMinecraftLinkStatus(issuedCode?.codeId ?? null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 同一レンダー内の連続クリックも防止する
  const requestInProgress = useRef(false);

  async function startLink(): Promise<void> {
    // 初回発行、または期限切れの場合だけ許可
    const canIssue = !issuedCode || linkStatus.status === 'expired';
    if (!canIssue || requestInProgress.current) return;

    requestInProgress.current = true;
    setLoading(true);
    setError(null);

    try {
      const result = await issueMinecraftLinkCode();

      setIssuedCode(result);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      requestInProgress.current = false;
      setLoading(false);
    }
  }

  return (
    <div className="page-stack">
      <PageHeader title="Minecraft連携" />

      <MinecraftLinkPanel
        status={
          !issuedCode
            ? 'not_started'
            : linkStatus.status === 'linked'
              ? 'linked'
              : linkStatus.status === 'expired'
                ? 'expired'
                : 'waiting'
        }
        code={linkStatus.status === 'linked' ? undefined : issuedCode?.code}
        expiresAt={issuedCode?.expiresAt}
        loading={loading}
        error={linkStatus.error ?? error}
        onStart={startLink}
      />

      <div className="review-actions">
        <ButtonLink to={paths.myPage} variant="secondary">
          マイページに戻る
        </ButtonLink>
      </div>
    </div>
  );
}

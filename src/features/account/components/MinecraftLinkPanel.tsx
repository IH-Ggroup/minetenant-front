import { useState } from 'react';
import { Button } from '@/shared/ui/Button';

export type MinecraftLinkStatus =
  'not_started' | 'waiting' | 'linked' | 'expired';

type MinecraftLinkPanelProps = {
  status: MinecraftLinkStatus;
  code?: string;
  expiresAt?: string;
  loading?: boolean;
  error?: string | null;
  onStart?: () => void;
};

const statusContents = {
  not_started: {
    title: 'Minecraft未連携',
    message: 'Minecraftアカウントとの連携はまだ行われていません。',
    action: 'Minecraft連携を開始する',
  },
  waiting: {
    title: '連携コード発行完了',
    message: 'Minecraft連携コードが発行されました。',
    action: 'Minecraft連携を開始する',
  },
  linked: {
    title: 'Minecraft連携完了',
    message: 'Minecraftアカウントとの連携が完了しました。',
    action: 'Minecraft連携完了',
  },
  expired: {
    title: '連携コード期限切れ',
    message: 'Minecraft連携コードの有効期限が切れました。',
    action: 'Minecraft連携コードの期限が切れています。',
  },
} satisfies Record<
  MinecraftLinkStatus,
  {
    title: string;
    message: string;
    action: string;
  }
>;

export function MinecraftLinkPanel({
  status,
  code,
  expiresAt,
  loading = false,
  error,
  onStart,
}: MinecraftLinkPanelProps) {
  const content = statusContents[status];
  const [copyMessage, setCopyMessage] = useState('');

  const formattedExpiry = expiresAt
    ? new Date(expiresAt).toLocaleString('ja-JP')
    : null;
  const handleCopy = async () => {
    if (!code) return;

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API is unavailable');
      }

      await navigator.clipboard.writeText(code);
      setCopyMessage('連携コードをコピーしました。');
    } catch {
      setCopyMessage(
        'コピーできませんでした。コードを手動でコピーしてください。',
      );
    }
  };

  return (
    <section className="panel page-stack">
      <h2>{content.title}</h2>
      <p>{content.message}</p>

      {status === 'waiting' && code && (
        <div className="page-stack">
          <p>以下のコードをMinecraftで使用してください。</p>
          <p aria-label="Minecraft連携コード">
            <strong>{code}</strong>
          </p>
          <Button type="button" variant="primary" onClick={handleCopy}>
            連携コードをコピー
          </Button>
          <p role="status" aria-live="polite">
            {copyMessage}
          </p>
          {formattedExpiry && <p>有効期限：{formattedExpiry}</p>}
        </div>
      )}

      {(status === 'not_started' || status === 'expired') && (
        <Button variant="primary" disabled={loading} onClick={onStart}>
          {loading
            ? '発行しています...'
            : status === 'expired'
              ? '再発行する'
              : content.action}
        </Button>
      )}

      {error && <p role="alert">{error}</p>}
    </section>
  );
}

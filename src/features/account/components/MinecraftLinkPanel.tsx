import { Button } from '@/shared/ui/Button';

export type MinecraftLinkStatus = 'not_started' | 'waiting';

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

  const formattedExpiry = expiresAt
    ? new Date(expiresAt).toLocaleString('ja-JP')
    : null;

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
          {formattedExpiry && <p>有効期限：{formattedExpiry}</p>}
        </div>
      )}

      {status === 'not_started' && (
        <Button variant="primary" disabled={loading} onClick={onStart}>
          {loading ? '発行しています...' : content.action}
        </Button>
      )}

      {error && <p role="alert">{error}</p>}
    </section>
  );
}

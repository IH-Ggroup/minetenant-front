import { paths } from '@/app/paths';
import { Button, ButtonLink } from '@/shared/ui/Button';

export type MinecraftLinkStatus =
  'not_started' | 'waiting' | 'completed' | 'expired' | 'failed';

type MinecraftLinkPanelProps = {
  status: MinecraftLinkStatus;
  code?: string;
  expiresAt?: string;
  loading?: boolean;
  error?: string | null;
  onStart?: () => void;
  onRetry?: () => void;
};

const statusContents = {
  not_started: {
    title: 'Minecraft未連携',
    message: 'Minecraftアカウントとの連携はまだ行われていません。',
    action: 'Minecraft連携を開始する',
    note: '',
  },
  waiting: {
    title: '連携を確認しています',
    message:
      'Minecraftでコードを入力してください。連携完了までお待ちください。',
    action: '連携状況を確認中...',
    note: '',
  },
  completed: {
    title: '連携完了！',
    message: 'Minecraftアカウントとの連携が正常に完了しています。',
    action: 'マイページに戻る',
    note: '',
  },
  expired: {
    title: '連携の有効期限切れ',
    message: '有効期限が切れています。もう一度連携を行ってください。',
    action: 'Minecraft連携をやり直す',
    note: '',
  },
  failed: {
    title: '連携に失敗しました',
    message: '正常に連携できませんでした。もう一度お試しください。',
    action: 'もう一度連携する',
    note: '',
  },
} satisfies Record<
  MinecraftLinkStatus,
  {
    title: string;
    message: string;
    action: string;
    note: string;
  }
>;

export function MinecraftLinkPanel({
  status,
  code,
  expiresAt,
  loading = false,
  error,
  onStart,
  onRetry,
}: MinecraftLinkPanelProps) {
  const content = statusContents[status];

  const canStart = status === 'not_started' || status === 'expired';
  const formattedExpiry = expiresAt
    ? new Date(expiresAt).toLocaleString('ja-JP')
    : null;

  return (
    <section className="panel page-stack">
      <h2>{content.title}</h2>
      <p>{content.message}</p>

      {status === 'waiting' && code && (
        <div className="page-stack">
          <p>以下のコードをMinecraftで入力してください。</p>
          <p aria-label="Minecraft連携コード">
            <strong>{code}</strong>
          </p>
          {formattedExpiry && <p>有効期限：{formattedExpiry}</p>}
        </div>
      )}

      {status === 'completed' ? (
        <ButtonLink to={paths.myPage} variant="secondary">
          {content.action}
        </ButtonLink>
      ) : canStart ? (
        <Button variant="primary" disabled={loading} onClick={onStart}>
          {loading ? '発行しています...' : content.action}
        </Button>
      ) : status === 'waiting' ? (
        <Button variant="secondary" disabled={loading} onClick={onRetry}>
          状態を再確認する
        </Button>
      ) : (
        <Button variant="primary" disabled={loading} onClick={onStart}>
          {content.action}
        </Button>
      )}

      {error && <p role="alert">{error}</p>}

      {content.note && <p>{content.note}</p>}
    </section>
  );
}

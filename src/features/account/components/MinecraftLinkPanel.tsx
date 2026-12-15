import { paths } from '@/app/paths';
import { Button, ButtonLink } from '@/shared/ui/Button';

export type MinecraftLinkStatus =
  | 'not_started'
  | 'waiting'
  | 'completed'
  | 'expired'
  | 'failed';

type MinecraftLinkPanelProps = {
  status: MinecraftLinkStatus;
};

const statusContents = {
  not_started: {
    title: 'Minecraft未連携',
    message: 'Minecraftアカウントとの連携はまだ行われていません。',
    action: 'Minecraft連携を開始する',
    actionType: 'disabled',
    note: '連携開始機能は現在利用できません。',
  },
  waiting: {
    title: '連携を確認しています',
    message: '確認が完了するまで、この画面のままお待ちください。',
    action: '連携状況を確認中...',
    actionType: 'disabled',
    note: '',
  },
  completed: {
    title: '連携完了！',
    message: 'Minecraftアカウントとの連携が正常に完了しています。',
    action: 'マイページに戻る',
    actionType: 'mypage',
    note: '',
  },
  expired: {
    title: '連携の有効期限切れ',
    message: '有効期限が切れています。もう一度連携を行ってください。',
    action: 'Minecraft連携をやり直す',
    actionType: 'disabled',
    note: '連携の再開始機能は現在利用できません。',
  },
  failed: {
    title: '連携に失敗しました',
    message: '正常に連携できませんでした。もう一度お試しください。',
    action: 'もう一度連携する',
    actionType: 'disabled',
    note: '再試行機能は現在利用できません。',
  },
} satisfies Record<
  MinecraftLinkStatus,
  {
    title: string;
    message: string;
    action: string;
    actionType: 'disabled' | 'mypage';
    note: string;
  }
>;

export function MinecraftLinkPanel({ status }: MinecraftLinkPanelProps) {
  const content = statusContents[status];

  return (
    <section className="panel page-stack">
      <h2>{content.title}</h2>
      <p>{content.message}</p>

      {content.actionType === 'mypage' ? (
        <ButtonLink to={paths.myPage} variant="secondary">
          {content.action}
        </ButtonLink>
      ) : (
        <Button variant="primary" disabled>
          {content.action}
        </Button>
      )}

      {content.note && <p>{content.note}</p>}
    </section>
  );
}
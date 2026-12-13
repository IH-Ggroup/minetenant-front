export type MinecraftLinkStatus =
  'not_started' | 'waiting' | 'completed' | 'expired' | 'failed';

type MinecraftLinkPanelProps = {
  status: MinecraftLinkStatus;
};

const statusContents = {
  not_started: {
    title: 'Minecraft連携はまだ開始されていません',
    message: 'Minecraftアカウントとの連携を開始してください。',
  },
  waiting: {
    title: 'Minecraft連携の確認中です',
    message: '連携の確認が完了するまでお待ちください。',
  },
  completed: {
    title: 'Minecraft連携が完了しました！',
    message: 'Minecraftアカウントとの連携が正常に完了しています。',
  },
  expired: {
    title: 'Minecraft連携の有効期限が切れています',
    message: '有効期限が切れました。もう一度連携を行ってください。',
  },
  failed: {
    title: 'Minecraft連携に失敗しました',
    message: '連携を完了できませんでした。最初からやり直してください。',
  },
} satisfies Record<
  MinecraftLinkStatus,
  {
    title: string;
    message: string;
  }
>;

export function MinecraftLinkPanel({ status }: MinecraftLinkPanelProps) {
  const content = statusContents[status];

  return (
    <section className="panel page-stack">
      <h2>{content.title}</h2>
      <p>{content.message}</p>
    </section>
  );
}

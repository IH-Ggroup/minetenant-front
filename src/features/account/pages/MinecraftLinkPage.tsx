import { paths } from '@/app/paths';
import { ButtonLink } from '@/shared/ui/Button';
import { PageHeader } from '@/shared/ui/PageHeader';
import { MinecraftLinkPanel } from '../components/MinecraftLinkPanel';

const statuses = [
  'not_started',
  'waiting',
  'completed',
  'expired',
  'failed',
] as const;

export function MinecraftLinkPage() {
  return (
    <div className="page-stack">
      <PageHeader title="Minecraft連携" />

      <p>以下はMinecraft連携の各状態の表示見本です。</p>

      {statuses.map((status) => (
        <MinecraftLinkPanel key={status} status={status} />
      ))}

      <div className="review-actions">
        <ButtonLink to={paths.myPage} variant="secondary">
          マイページに戻る
        </ButtonLink>
      </div>
    </div>
  );
}

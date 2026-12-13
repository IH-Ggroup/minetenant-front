import { ButtonLink } from '@/shared/ui/Button';
import { PageHeader } from '@/shared/ui/PageHeader';
import { paths } from '@/app/paths';
import { MinecraftLinkPanel } from '../components/MinecraftLinkPanel';

export function MinecraftLinkPage() {
  return (
    <div className="page-stack">
      <PageHeader title="Minecraft連携" />

      <MinecraftLinkPanel status="not_started" />

      <div className="review-actions">
        <ButtonLink to={paths.myPage} variant="secondary">
          マイページに戻る
        </ButtonLink>
      </div>
    </div>
  );
}

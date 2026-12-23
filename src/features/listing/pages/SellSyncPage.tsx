import { ArrowRight, Info, Package } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import { getProduct } from '@/api/products';
import { paths } from '@/app/paths';
import { useBuildJobStatus } from '@/features/listing/hooks/useBuildJobStatus';
import type { Product } from '@/domain/models';
import { ButtonLink } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { StepIndicator } from '@/shared/ui/StepIndicator';
import { SyncFlow } from '@/shared/ui/SyncFlow';

const BUILD_JOB_STATUS_LABELS = {
  waiting: '建築待機中',
  processing: '建築処理中',
  completed: '建築完了',
  failed: '建築失敗',
} as const;

export function SellSyncPage() {
  const { productId = '' } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const { overview, error } = useBuildJobStatus();

  useEffect(() => {
    if (!productId) {
      return;
    }

    getProduct(productId)
      .then(setProduct)
      .catch(() => {
        setProduct(null);
      });
  }, [productId]);

  if (!product) {
    return (
      <EmptyState
        icon={<Package size={32} />}
        title="同期する商品が見つかりません"
        description="商品を出品してから同期画面へ進んでください。"
        action={<ButtonLink to={paths.sell}>商品を出品する</ButtonLink>}
      />
    );
  }

  return (
    <div className="narrow-page page-stack">
      <StepIndicator
        steps={['商品情報', '内容確認', 'Minecraft同期', '完了']}
        currentStep={3}
        label="商品出品"
      />

      <section className="panel sync-stage">
        <div className="sync-stage__heading">
          <h1>Minecraft同期状況</h1>
          <p>店舗の建築ジョブの状態を表示します。</p>
        </div>

        <SyncFlow activeStep={3} />

        <div className="demo-notice" role="status">
          <Info size={18} aria-hidden="true" />

          <div>
            <strong>建築ジョブの状態</strong>

            {error ? (
              <p role="alert">{error}</p>
            ) : overview === null ? (
              <p>建築状態を確認しています。</p>
            ) : overview.job === null ? (
              <p>現在、建築ジョブはありません。</p>
            ) : (
              <>
                <p>{BUILD_JOB_STATUS_LABELS[overview.job.status]}</p>

                <p>
                  {overview.job.templateName}
                  （Lv.{overview.job.targetLevel}）
                </p>

                {overview.job.status === 'failed' &&
                  overview.job.failureCode && (
                    <p role="alert">エラーコード：{overview.job.failureCode}</p>
                  )}
              </>
            )}
          </div>
        </div>

        <div className="sync-stage__actions">
          <ButtonLink to={paths.sellComplete(product.id)}>
            完了画面へ
            <ArrowRight size={18} aria-hidden="true" />
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}

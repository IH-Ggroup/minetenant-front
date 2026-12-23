import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/api/client';
import { getLatestBuildJob } from '@/api/build-jobs';
import type { BuildJobOverview } from '@/domain/models';

import { useBuildJobStatus } from './useBuildJobStatus';

vi.mock('@/api/build-jobs', () => ({
  getLatestBuildJob: vi.fn(),
}));

const mockGetLatestBuildJob = vi.mocked(getLatestBuildJob);

const createOverview = (
  status: 'waiting' | 'processing' | 'completed' | 'failed',
): BuildJobOverview => ({
  storeLevel: 2,
  builtLevel: status === 'completed' ? 1 : 0,
  nextBuildableLevel: 2,
  canRequestBuild: false,
  job: {
    id: '0d98d85e-baa6-4e7f-986c-85ac3ad82921',
    kind: 'initial_build',
    targetLevel: 1,
    templateName: 'Lv.1 店舗建築',
    status,
    failureCode: status === 'failed' ? 'PLOT_NOT_READY' : null,
    createdAt: '2026-11-25T08:00:00.000000Z',
    updatedAt: '2026-11-25T08:00:04.000000Z',
  },
});

describe('useBuildJobStatus', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('初回は即時に建築ジョブを取得する', async () => {
    mockGetLatestBuildJob.mockResolvedValue(createOverview('waiting'));

    const { result } = renderHook(() => useBuildJobStatus());

    expect(mockGetLatestBuildJob).toHaveBeenCalledTimes(1);

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.overview?.job?.status).toBe('waiting');
    expect(result.current.error).toBeNull();
  });

  it('waitingの場合は3秒後に再取得する', async () => {
    mockGetLatestBuildJob.mockResolvedValue(createOverview('waiting'));

    renderHook(() => useBuildJobStatus());

    await act(async () => {
      await Promise.resolve();
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2999);
    });

    expect(mockGetLatestBuildJob).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(mockGetLatestBuildJob).toHaveBeenCalledTimes(2);
  });

  it('processingの場合もポーリングを継続する', async () => {
    mockGetLatestBuildJob.mockResolvedValue(createOverview('processing'));

    renderHook(() => useBuildJobStatus());

    await act(async () => {
      await Promise.resolve();
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });

    expect(mockGetLatestBuildJob).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['completed', createOverview('completed')],
    ['failed', createOverview('failed')],
    [
      'jobなし',
      {
        storeLevel: 1,
        builtLevel: 0,
        nextBuildableLevel: null,
        canRequestBuild: false,
        job: null,
      },
    ],
  ])('%sの場合はポーリングを停止する', async (_label, overview) => {
    mockGetLatestBuildJob.mockResolvedValue(overview);

    renderHook(() => useBuildJobStatus());

    await act(async () => {
      await Promise.resolve();
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000);
    });

    expect(mockGetLatestBuildJob).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['408', new ApiError(408, 'Timeout')],
    ['429', new ApiError(429, 'Too Many Requests')],
    ['500', new ApiError(500, 'Server Error')],
    ['通信エラー', new ApiError(0, 'Network Error')],
  ])('%sの場合はポーリングを継続する', async (_label, error) => {
    mockGetLatestBuildJob
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce(createOverview('waiting'));

    renderHook(() => useBuildJobStatus());

    await act(async () => {
      await Promise.resolve();
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });

    expect(mockGetLatestBuildJob).toHaveBeenCalledTimes(2);
  });

  it('致命的な400系エラーでは停止する', async () => {
    mockGetLatestBuildJob.mockRejectedValue(new ApiError(403, 'Forbidden'));

    const { result } = renderHook(() => useBuildJobStatus());

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.error).toBe(
      '建築状態を取得できません。ページを再読み込みしてください。',
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000);
    });

    expect(mockGetLatestBuildJob).toHaveBeenCalledTimes(1);
  });

  it('アンマウント時に通信をキャンセルする', () => {
    mockGetLatestBuildJob.mockImplementation(() => new Promise(() => {}));

    const { unmount } = renderHook(() => useBuildJobStatus());

    const signal = mockGetLatestBuildJob.mock.calls[0][0];

    expect(signal?.aborted).toBe(false);

    unmount();

    expect(signal?.aborted).toBe(true);
  });

  it('前回の取得が完了するまで次のGETを開始しない', async () => {
    let resolveRequest!: (value: BuildJobOverview) => void;

    mockGetLatestBuildJob.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
    );

    mockGetLatestBuildJob.mockResolvedValue(createOverview('waiting'));

    renderHook(() => useBuildJobStatus());

    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000);
    });

    expect(mockGetLatestBuildJob).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveRequest(createOverview('waiting'));
      await Promise.resolve();
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2999);
    });

    expect(mockGetLatestBuildJob).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(mockGetLatestBuildJob).toHaveBeenCalledTimes(2);
  });
});

import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/api/client';
import {
  getMinecraftLinkCodeStatus,
  type MinecraftLinkCodeStatus,
} from '@/api/minecraft-link';

import { useMinecraftLinkStatus } from './useMinecraftLinkStatus';

vi.mock('@/api/minecraft-link', () => ({
  getMinecraftLinkCodeStatus: vi.fn(),
}));

const CODE_ID = '9dc797a3-c48d-4a87-bf5a-b0be676dc723';

const statusResponse: MinecraftLinkCodeStatus = {
  codeId: CODE_ID,
  status: 'pending',
  expiresAt: '2026-11-24T02:10:00.000000Z',
};

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;

  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

describe('useMinecraftLinkStatus', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('codeIdがnullの場合はGETしない', () => {
    const { result } = renderHook(() => useMinecraftLinkStatus(null));

    expect(result.current).toEqual({
      status: null,
      error: null,
    });

    expect(getMinecraftLinkCodeStatus).not.toHaveBeenCalled();
  });

  it('初回に連携状態をGETする', async () => {
    vi.mocked(getMinecraftLinkCodeStatus).mockResolvedValue(statusResponse);

    const { result } = renderHook(() => useMinecraftLinkStatus(CODE_ID));

    await act(async () => {
      await Promise.resolve();
    });

    expect(getMinecraftLinkCodeStatus).toHaveBeenCalledOnce();

    expect(getMinecraftLinkCodeStatus).toHaveBeenCalledWith(
      CODE_ID,
      expect.any(AbortSignal),
    );

    expect(result.current).toEqual({
      status: 'pending',
      error: null,
    });
  });

  it('pendingの場合は前回GET完了から約3秒後に再GETする', async () => {
    vi.mocked(getMinecraftLinkCodeStatus).mockResolvedValue(statusResponse);

    renderHook(() => useMinecraftLinkStatus(CODE_ID));

    await act(async () => {
      await Promise.resolve();
    });

    expect(getMinecraftLinkCodeStatus).toHaveBeenCalledOnce();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2999);
    });

    expect(getMinecraftLinkCodeStatus).toHaveBeenCalledOnce();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(getMinecraftLinkCodeStatus).toHaveBeenCalledTimes(2);
  });

  it('GET完了前に次のGETを開始しない', async () => {
    const deferred = createDeferred<MinecraftLinkCodeStatus>();

    vi.mocked(getMinecraftLinkCodeStatus)
      .mockReturnValueOnce(deferred.promise)
      .mockResolvedValue(statusResponse);

    renderHook(() => useMinecraftLinkStatus(CODE_ID));

    expect(getMinecraftLinkCodeStatus).toHaveBeenCalledOnce();

    // 最初のGETが完了していない状態で3秒経過
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });

    expect(getMinecraftLinkCodeStatus).toHaveBeenCalledOnce();

    // 最初のGETを完了させる
    await act(async () => {
      deferred.resolve(statusResponse);
      await deferred.promise;
    });

    // 完了後3秒経過
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });

    expect(getMinecraftLinkCodeStatus).toHaveBeenCalledTimes(2);
  });

  it.each(['linked', 'expired'] as const)(
    '%sを受信したらGETを停止する',
    async (status) => {
      vi.mocked(getMinecraftLinkCodeStatus).mockResolvedValue({
        ...statusResponse,
        status,
      });

      const { result } = renderHook(() => useMinecraftLinkStatus(CODE_ID));

      await act(async () => {
        await Promise.resolve();
      });

      expect(result.current.status).toBe(status);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(10000);
      });

      expect(getMinecraftLinkCodeStatus).toHaveBeenCalledOnce();
    },
  );

  it('致命的な4xxエラーの場合は再取得を停止する', async () => {
    vi.mocked(getMinecraftLinkCodeStatus).mockRejectedValue(
      new ApiError(401, 'Unauthorized', 'UNAUTHORIZED'),
    );

    const { result } = renderHook(() => useMinecraftLinkStatus(CODE_ID));

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.error).toBe(
      'Minecraft連携状態を取得できません。ページを再読み込みしてください。',
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10000);
    });

    expect(getMinecraftLinkCodeStatus).toHaveBeenCalledOnce();
  });

  it('一時的な通信失敗では連携解除と判断せず再試行する', async () => {
    vi.mocked(getMinecraftLinkCodeStatus)
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValue(statusResponse);

    const { result } = renderHook(() => useMinecraftLinkStatus(CODE_ID));

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.status).toBe('pending');
    expect(result.current.error).toBeNull();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });

    expect(getMinecraftLinkCodeStatus).toHaveBeenCalledTimes(2);
  });

  it('unmount時に進行中のGETをAbortする', () => {
    const deferred = createDeferred<MinecraftLinkCodeStatus>();

    vi.mocked(getMinecraftLinkCodeStatus).mockReturnValue(deferred.promise);

    const { unmount } = renderHook(() => useMinecraftLinkStatus(CODE_ID));

    const signal = vi.mocked(getMinecraftLinkCodeStatus).mock.calls[0][1];

    expect(signal).toBeInstanceOf(AbortSignal);
    expect(signal?.aborted).toBe(false);

    unmount();

    expect(signal?.aborted).toBe(true);
  });
});

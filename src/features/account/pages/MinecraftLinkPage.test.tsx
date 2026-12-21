import type { ReactNode, ButtonHTMLAttributes } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { issueMinecraftLinkCode } from '@/api/minecraft-link';
import { MinecraftLinkPage } from './MinecraftLinkPage';

const { mockUseMinecraftLinkStatus } = vi.hoisted(() => ({
  mockUseMinecraftLinkStatus: vi.fn(),
}));

vi.mock('@/api/minecraft-link', () => ({
  issueMinecraftLinkCode: vi.fn(),
}));

vi.mock('@/features/account/hooks/useMinecraftLinkStatus', () => ({
  useMinecraftLinkStatus: mockUseMinecraftLinkStatus,
}));

vi.mock('@/app/paths', () => ({
  paths: { myPage: '/mypage' },
}));

vi.mock('@/shared/ui/PageHeader', () => ({
  PageHeader: () => <h1>Minecraft連携</h1>,
}));

vi.mock('@/shared/ui/Button', () => ({
  ButtonLink: ({ children }: { children: ReactNode }) => (
    <a href="/mypage">{children}</a>
  ),
  Button: ({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>{children}</button>
  ),
}));

const issuedCode = {
  codeId: '9dc797a3-c48d-4a87-bf5a-b0be676dc723',
  code: '7KMQ-3RWP-A9TX',
  status: 'pending' as const,
  expiresAt: '2026-11-24T02:10:00.000000Z',
};

const renewedCode = {
  codeId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  code: 'ABCDE-FGHIJ-KMNP',
  status: 'pending' as const,
  expiresAt: '2026-11-24T02:20:00.000000Z',
};

let currentStatus: 'pending' | 'expired';

async function renderExpiredPage() {
  currentStatus = 'pending';

  const view = render(<MinecraftLinkPage />);

  // 最初の連携コードを発行
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Minecraft連携を開始する',
    }),
  );

  await waitFor(() => {
    expect(issueMinecraftLinkCode).toHaveBeenCalledOnce();
    expect(screen.getByText(issuedCode.code)).toBeInTheDocument();
  });

  // 期限切れ状態に変更
  currentStatus = 'expired';
  view.rerender(<MinecraftLinkPage />);

  await waitFor(() => {
    expect(
      screen.getByRole('button', { name: '再発行する' }),
    ).toBeInTheDocument();
  });

  return view;
}

describe('MinecraftLinkPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    currentStatus = 'pending';

    mockUseMinecraftLinkStatus.mockImplementation((codeId: string | null) => {
      if (!codeId) {
        return { status: null, error: null };
      }

      return {
        status: codeId === renewedCode.codeId ? 'pending' : currentStatus,
        error: null,
      };
    });
  });

  it('期限切れの場合は再発行できる', async () => {
    vi.mocked(issueMinecraftLinkCode)
      .mockResolvedValueOnce(issuedCode)
      .mockResolvedValueOnce(renewedCode);

    await renderExpiredPage();

    fireEvent.click(screen.getByRole('button', { name: '再発行する' }));

    await waitFor(() => {
      expect(issueMinecraftLinkCode).toHaveBeenCalledTimes(2);
    });

    await waitFor(() => {
      expect(screen.getByText(renewedCode.code)).toBeInTheDocument();
    });
  });

  it('再発行ボタンを連打してもAPI呼び出しは1回だけ', async () => {
    let resolveIssue!: (value: typeof renewedCode) => void;

    vi.mocked(issueMinecraftLinkCode)
      .mockResolvedValueOnce(issuedCode)
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveIssue = resolve;
          }),
      );

    await renderExpiredPage();

    const button = screen.getByRole('button', {
      name: '再発行する',
    });

    fireEvent.click(button);
    fireEvent.click(button);

    expect(issueMinecraftLinkCode).toHaveBeenCalledTimes(2);

    resolveIssue(renewedCode);

    await waitFor(() => {
      expect(screen.getByText(renewedCode.code)).toBeInTheDocument();
    });
  });

  it('再発行に失敗した場合はエラーを表示する', async () => {
    vi.mocked(issueMinecraftLinkCode)
      .mockResolvedValueOnce(issuedCode)
      .mockRejectedValueOnce(new Error('Network Error'));

    await renderExpiredPage();

    fireEvent.click(screen.getByRole('button', { name: '再発行する' }));

    await waitFor(() => {
      expect(issueMinecraftLinkCode).toHaveBeenCalledTimes(2);
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    expect(screen.queryByText(renewedCode.code)).not.toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: '再発行する' }),
    ).toBeInTheDocument();
  });

  it('再発行成功後は新しいコードだけ表示して待機状態に戻る', async () => {
    vi.mocked(issueMinecraftLinkCode)
      .mockResolvedValueOnce(issuedCode)
      .mockResolvedValueOnce(renewedCode);

    await renderExpiredPage();

    fireEvent.click(screen.getByRole('button', { name: '再発行する' }));

    await waitFor(() => {
      expect(screen.getByText(renewedCode.code)).toBeInTheDocument();
    });

    expect(screen.queryByText(issuedCode.code)).not.toBeInTheDocument();

    expect(screen.getByText('連携コード発行完了')).toBeInTheDocument();

    expect(
      screen.getByText('以下のコードをMinecraftで使用してください。'),
    ).toBeInTheDocument();

    expect(issueMinecraftLinkCode).toHaveBeenCalledTimes(2);
  });
});

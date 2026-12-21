import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const BASE_URL = 'http://localhost:8787/api/v1';
const fetchMock = vi.fn<typeof fetch>();
let minecraftLink: typeof import('./minecraft-link');

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

beforeEach(async () => {
  vi.resetModules();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('VITE_API_BASE_URL', BASE_URL);
  document.cookie = 'XSRF-TOKEN=test-token; Path=/';
  minecraftLink = await import('./minecraft-link');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  document.cookie = 'XSRF-TOKEN=; Path=/; Max-Age=0';
});

describe('Minecraft Link API', () => {
  const issued = {
    codeId: '9dc797a3-c48d-4a87-bf5a-b0be676dc723',
    code: '7KMQ-3RWP-A9TX',
    status: 'pending',
    expiresAt: '2026-11-24T02:10:00.000000Z',
  };

  it('連携コードをPOSTで発行する', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: issued }, 201));

    await minecraftLink.issueMinecraftLinkCode();

    expect(fetchMock.mock.calls[0][0]).toBe(
      `${BASE_URL}/minecraft-links/codes`,
    );

    const request = fetchMock.mock.calls[0][1]!;

    expect(request).toMatchObject({
      method: 'POST',
      credentials: 'include',
    });

    expect(request.body).toBeUndefined();

    const headers = new Headers(request.headers);
    expect(headers.get('Accept')).toBe('application/json');
    expect(headers.get('X-XSRF-TOKEN')).toBe('test-token');
  });

  it('発行レスポンスのdataを展開して返す', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: issued }, 201));

    await expect(minecraftLink.issueMinecraftLinkCode()).resolves.toEqual(
      issued,
    );
  });

  it('不正なコード形式を拒否する', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          data: { ...issued, code: 'INVALID-CODE' },
        },
        201,
      ),
    );

    await expect(minecraftLink.issueMinecraftLinkCode()).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('不正なcodeIdを含むレスポンスを拒否する', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          data: { ...issued, codeId: 'invalid-id' },
        },
        201,
      ),
    );

    await expect(minecraftLink.issueMinecraftLinkCode()).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('pending以外のstatusを拒否する', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          data: { ...issued, status: 'linked' },
        },
        201,
      ),
    );

    await expect(minecraftLink.issueMinecraftLinkCode()).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('不正な有効期限を拒否する', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          data: { ...issued, expiresAt: 'invalid-date' },
        },
        201,
      ),
    );

    await expect(minecraftLink.issueMinecraftLinkCode()).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('dataがないレスポンスを拒否する', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ message: 'Invalid response' }, 201),
    );

    await expect(minecraftLink.issueMinecraftLinkCode()).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('409のAPIエラーを保持する', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          message: 'Minecraftアカウントはすでに連携されています。',
          code: 'MINECRAFT_ACCOUNT_ALREADY_LINKED',
        },
        409,
      ),
    );

    await expect(minecraftLink.issueMinecraftLinkCode()).rejects.toMatchObject({
      status: 409,
      code: 'MINECRAFT_ACCOUNT_ALREADY_LINKED',
    });

    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it.each([
    [401, '未ログイン'],
    [419, 'CSRF不一致'],
    [422, 'リクエスト不正'],
    [429, 'リクエスト過多'],
    [500, 'サーバーエラー'],
  ])('%iエラーを自動再送せず保持する', async (httpStatus) => {
    fetchMock.mockResolvedValue(
      jsonResponse({ message: 'API error' }, httpStatus),
    );

    await expect(minecraftLink.issueMinecraftLinkCode()).rejects.toMatchObject({
      status: httpStatus,
    });

    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('通信失敗をNETWORK_ERRORとして呼び出し元へ伝える', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(minecraftLink.issueMinecraftLinkCode()).rejects.toMatchObject({
      status: 0,
      code: 'NETWORK_ERROR',
      message:
        'APIに接続できません。ネットワークやサーバーの起動状態を確認してください。',
    });

    expect(fetchMock).toHaveBeenCalledOnce();
  });
  it('連携状態をGETで取得する', async () => {
    const status = {
      codeId: issued.codeId,
      status: 'linked',
      expiresAt: issued.expiresAt,
    };

    fetchMock.mockResolvedValue(jsonResponse({ data: status }, 200));

    await expect(
      minecraftLink.getMinecraftLinkCodeStatus(issued.codeId),
    ).resolves.toEqual(status);

    expect(fetchMock.mock.calls[0][0]).toBe(
      `${BASE_URL}/minecraft-links/codes/${issued.codeId}`,
    );

    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: 'GET',
      credentials: 'include',
    });
  });

  it.each(['pending', 'linked', 'expired'] as const)(
    '%sの状態を取得できる',
    async (status) => {
      fetchMock.mockResolvedValue(
        jsonResponse(
          {
            data: {
              codeId: issued.codeId,
              status,
              expiresAt: issued.expiresAt,
            },
          },
          200,
        ),
      );

      await expect(
        minecraftLink.getMinecraftLinkCodeStatus(issued.codeId),
      ).resolves.toMatchObject({ status });
    },
  );
});

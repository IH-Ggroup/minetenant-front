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

  const status = {
    codeId: issued.codeId,
    status: 'linked',
    expiresAt: issued.expiresAt,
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

  it('不正な発行コードを拒否する', async () => {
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

  it('状態を正しいURLへGETする', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: status }));

    await minecraftLink.getMinecraftLinkCodeStatus(issued.codeId);

    expect(fetchMock.mock.calls[0][0]).toBe(
      `${BASE_URL}/minecraft-links/codes/${issued.codeId}`,
    );

    const request = fetchMock.mock.calls[0][1]!;

    expect(request).toMatchObject({
      method: 'GET',
      credentials: 'include',
    });

    expect(new Headers(request.headers).get('X-XSRF-TOKEN')).toBeNull();
  });

  it.each(['pending', 'linked', 'expired'] as const)(
    '%s状態を取得できる',
    async (linkStatus) => {
      const result = { ...status, status: linkStatus };

      fetchMock.mockResolvedValue(jsonResponse({ data: result }));

      await expect(
        minecraftLink.getMinecraftLinkCodeStatus(issued.codeId),
      ).resolves.toEqual(result);
    },
  );

  it('不正なcodeIdをAPI送信前に拒否する', async () => {
    await expect(
      minecraftLink.getMinecraftLinkCodeStatus('invalid-id'),
    ).rejects.toMatchObject({
      status: 404,
      code: 'MINECRAFT_LINK_CODE_NOT_FOUND',
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('未知のstatusをINVALID_RESPONSEとして拒否する', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        data: { ...status, status: 'unknown' },
      }),
    );

    await expect(
      minecraftLink.getMinecraftLinkCodeStatus(issued.codeId),
    ).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('不正なcodeIdを含むレスポンスを拒否する', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        data: { ...status, codeId: 'invalid-id' },
      }),
    );

    await expect(
      minecraftLink.getMinecraftLinkCodeStatus(issued.codeId),
    ).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('APIエラーのstatusを保持する', async () => {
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

  it.each([401, 419, 429, 500])(
    '%iエラーを自動再送せず保持する',
    async (httpStatus) => {
      fetchMock.mockResolvedValue(
        jsonResponse({ message: 'API error' }, httpStatus),
      );

      await expect(
        minecraftLink.issueMinecraftLinkCode(),
      ).rejects.toMatchObject({
        status: httpStatus,
      });

      expect(fetchMock).toHaveBeenCalledOnce();
    },
  );
});

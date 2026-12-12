import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const BASE_URL = 'http://localhost:8787/api/v1';
const fetchMock = vi.fn<typeof fetch>();
let buildJobs: typeof import('./build-jobs');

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
  document.cookie = 'XSRF-TOKEN=valid%2Btoken; Path=/';
  buildJobs = await import('./build-jobs');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  document.cookie = 'XSRF-TOKEN=; Max-Age=0; Path=/';
});

describe('Build Jobs API', () => {
  const job = {
    id: '0d98d85e-baa6-4e7f-986c-85ac3ad82921',
    kind: 'initial_build',
    targetLevel: 1,
    templateName: 'Lv.1 店舗建築',
    status: 'completed',
    failureCode: null,
    createdAt: '2026-11-25T08:00:00.000000Z',
    updatedAt: '2026-11-25T08:00:04.000000Z',
  };

  const overview = {
    storeLevel: 2,
    builtLevel: 1,
    nextBuildableLevel: 2,
    canRequestBuild: true,
    job,
  };

  it('正しいURLへGETする', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: overview }));

    await buildJobs.getLatestBuildJob();

    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE_URL}/build-jobs/latest`);

    const request = fetchMock.mock.calls[0][1]!;

    expect(request).toMatchObject({
      method: 'GET',
      credentials: 'include',
    });

    expect(new Headers(request.headers).get('Accept')).toBe('application/json');

    expect(new Headers(request.headers).get('X-XSRF-TOKEN')).toBeNull();
  });

  it('dataを展開して返す', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: overview }));

    await expect(buildJobs.getLatestBuildJob()).resolves.toEqual(overview);
  });

  it('jobがnullの場合も正常に返す', async () => {
    const result = {
      storeLevel: 0,
      builtLevel: 0,
      nextBuildableLevel: null,
      canRequestBuild: false,
      job: null,
    };

    fetchMock.mockResolvedValue(jsonResponse({ data: result }));

    await expect(buildJobs.getLatestBuildJob()).resolves.toEqual(result);
  });

  it.each([401, 403, 404, 500])('%iエラーを保持する', async (status) => {
    fetchMock.mockResolvedValue(jsonResponse({ message: 'API error' }, status));

    await expect(buildJobs.getLatestBuildJob()).rejects.toMatchObject({
      status,
    });

    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('未知のstatusをINVALID_RESPONSEとして拒否する', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        data: {
          ...overview,
          job: { ...job, status: 'unknown' },
        },
      }),
    );

    await expect(buildJobs.getLatestBuildJob()).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('未知のfailureCodeを拒否する', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        data: {
          ...overview,
          job: {
            ...job,
            status: 'failed',
            failureCode: 'UNKNOWN_ERROR',
          },
        },
      }),
    );

    await expect(buildJobs.getLatestBuildJob()).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('未知のkindを拒否する', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        data: {
          ...overview,
          job: { ...job, kind: 'unknown' },
        },
      }),
    );

    await expect(buildJobs.getLatestBuildJob()).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('不正なJSONを拒否する', async () => {
    fetchMock.mockResolvedValue(
      new Response('invalid json', {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(buildJobs.getLatestBuildJob()).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });
});

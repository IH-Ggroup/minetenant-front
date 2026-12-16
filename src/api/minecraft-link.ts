import type {
  MinecraftLinkCodeIssued,
  MinecraftLinkCodeStatus,
} from '@/domain/models';

import { ApiError, apiRequest } from './client';

const CODE_PATTERN =
  /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}(?:-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}){2}$/;

const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const STATUSES: readonly MinecraftLinkCodeStatus['status'][] = [
  'pending',
  'linked',
  'expired',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function invalidResponse(): never {
  throw new ApiError(
    200,
    'Minecraft連携APIの応答形式が正しくありません。',
    'INVALID_RESPONSE',
  );
}

function isValidDate(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim() !== '' &&
    !Number.isNaN(Date.parse(value))
  );
}

function validateIssuedCode(value: unknown): MinecraftLinkCodeIssued {
  if (!isRecord(value)) return invalidResponse();

  const { codeId, code, status, expiresAt } = value;

  if (
    typeof codeId !== 'string' ||
    !UUID_V4_PATTERN.test(codeId) ||
    typeof code !== 'string' ||
    !CODE_PATTERN.test(code) ||
    status !== 'pending' ||
    !isValidDate(expiresAt)
  ) {
    return invalidResponse();
  }

  return { codeId, code, status, expiresAt };
}

function validateCodeStatus(value: unknown): MinecraftLinkCodeStatus {
  if (!isRecord(value)) return invalidResponse();

  const { codeId, status, expiresAt } = value;

  if (
    typeof codeId !== 'string' ||
    !UUID_V4_PATTERN.test(codeId) ||
    typeof status !== 'string' ||
    !STATUSES.includes(status as MinecraftLinkCodeStatus['status']) ||
    !isValidDate(expiresAt)
  ) {
    return invalidResponse();
  }

  return {
    codeId,
    status: status as MinecraftLinkCodeStatus['status'],
    expiresAt,
  };
}

/** ログイン中の利用者のMinecraft連携コードを発行する。 */
export async function issueMinecraftLinkCode(): Promise<MinecraftLinkCodeIssued> {
  const result = await apiRequest<unknown>('/minecraft-links/codes', {
    method: 'POST',
  });

  return validateIssuedCode(result);
}

/** 発行済みMinecraft連携コードの状態を取得する。 */
export async function getMinecraftLinkCodeStatus(
  codeId: string,
): Promise<MinecraftLinkCodeStatus> {
  if (!UUID_V4_PATTERN.test(codeId)) {
    throw new ApiError(
      404,
      'Minecraft連携コードが見つかりません。',
      'MINECRAFT_LINK_CODE_NOT_FOUND',
    );
  }

  const result = await apiRequest<unknown>(
    `/minecraft-links/codes/${encodeURIComponent(codeId)}`,
  );

  return validateCodeStatus(result);
}

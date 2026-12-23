import type {
  BuildJobFailureCode,
  BuildJobKind,
  BuildJobOverview,
  BuildJobStatus,
  BuildJobView,
} from '@/domain/models';

import { ApiError, apiRequest } from './client';

const BUILD_JOB_FAILURE_CODES: readonly BuildJobFailureCode[] = [
  'TEMPLATE_NOT_AVAILABLE',
  'PLOT_NOT_REGISTERED',
  'PLOT_NOT_READY',
  'WORLD_APPLY_FAILED',
  'SERVER_STATE_CONFLICT',
  'LEASE_RETRY_EXHAUSTED',
];

const BUILD_JOB_KINDS: readonly BuildJobKind[] = [
  'initial_build',
  'level_upgrade',
];

const BUILD_JOB_STATUSES: readonly BuildJobStatus[] = [
  'waiting',
  'processing',
  'completed',
  'failed',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function invalidResponse(): never {
  throw new ApiError(
    200,
    '建築jobの応答形式が正しくありません。',
    'INVALID_RESPONSE',
  );
}

function validateBuildJob(value: unknown): BuildJobView {
  if (!isRecord(value)) return invalidResponse();

  const {
    id,
    kind,
    targetLevel,
    templateName,
    status,
    failureCode,
    createdAt,
    updatedAt,
  } = value;

  if (
    typeof id !== 'string' ||
    typeof targetLevel !== 'number' ||
    !Number.isInteger(targetLevel) ||
    typeof templateName !== 'string' ||
    typeof createdAt !== 'string' ||
    typeof updatedAt !== 'string' ||
    !BUILD_JOB_KINDS.includes(kind as BuildJobKind) ||
    !BUILD_JOB_STATUSES.includes(status as BuildJobStatus) ||
    !(
      failureCode === null ||
      (typeof failureCode === 'string' &&
        BUILD_JOB_FAILURE_CODES.includes(failureCode as BuildJobFailureCode))
    ) ||
    (status === 'failed' && failureCode === null) ||
    (status !== 'failed' && failureCode !== null)
  ) {
    return invalidResponse();
  }

  return {
    id,
    kind: kind as BuildJobKind,
    targetLevel,
    templateName,
    status: status as BuildJobStatus,
    failureCode: failureCode as BuildJobFailureCode | null,
    createdAt,
    updatedAt,
  };
}

function validateBuildJobOverview(value: unknown): BuildJobOverview {
  if (!isRecord(value)) return invalidResponse();

  const { storeLevel, builtLevel, nextBuildableLevel, canRequestBuild, job } =
    value;

  if (
    typeof storeLevel !== 'number' ||
    !Number.isInteger(storeLevel) ||
    typeof builtLevel !== 'number' ||
    !Number.isInteger(builtLevel) ||
    !(
      nextBuildableLevel === null ||
      (typeof nextBuildableLevel === 'number' &&
        Number.isInteger(nextBuildableLevel))
    ) ||
    typeof canRequestBuild !== 'boolean' ||
    !(job === null || isRecord(job))
  ) {
    return invalidResponse();
  }

  return {
    storeLevel,
    builtLevel,
    nextBuildableLevel,
    canRequestBuild,
    job: job === null ? null : validateBuildJob(job),
  };
}

export async function getLatestBuildJob(
  signal?: AbortSignal,
): Promise<BuildJobOverview> {
  const overview = await apiRequest<unknown>('/build-jobs/latest', {
    signal,
  });

  return validateBuildJobOverview(overview);
}

/** Status of one dependency check. */
export type HealthCheckStatus = "ok" | "failed";

export interface HealthChecks {
  database: HealthCheckStatus;
  redis: HealthCheckStatus;
}

export interface HealthData {
  status: "ok" | "unavailable";
  checks: HealthChecks;
}

/** Pagination metadata returned with list responses. */
export interface PaginationMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  from: number | null;
  to: number | null;
}

/** Metadata present on every API response. */
export interface ApiMeta {
  timestamp: string;
  pagination?: PaginationMeta;
  [key: string]: unknown;
}

/** Navigation links returned with paginated responses. */
export interface ApiLinks {
  first: string | null;
  prev: string | null;
  next: string | null;
  last: string | null;
}

/** Every successful API response uses this envelope. */
export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta: ApiMeta;
  links?: ApiLinks;
}

/** Field-level validation messages keyed by field name. */
export type ValidationErrors = Record<string, string[]>;

export interface ApiErrorBody {
  code: string;
  message: string;
  details: ValidationErrors | Record<string, unknown> | null;
}

/** Every failed API response uses this envelope. */
export interface ApiFailure {
  success: false;
  error: ApiErrorBody;
  meta: ApiMeta;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export function isApiSuccess<T>(value: unknown): value is ApiSuccess<T> {
  return (
    isRecord(value) &&
    value.success === true &&
    "data" in value &&
    isRecord(value.meta)
  );
}

export function isApiFailure(value: unknown): value is ApiFailure {
  return (
    isRecord(value) &&
    value.success === false &&
    isRecord(value.error) &&
    typeof value.error.code === "string" &&
    typeof value.error.message === "string"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

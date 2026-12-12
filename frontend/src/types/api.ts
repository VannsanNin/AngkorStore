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

export interface ApiMeta {
  timestamp?: string;
}

/** Every successful API response uses this envelope. */
export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: ApiMeta;
}

import { Suspense } from "react";
import { connection } from "next/server";
import { ApiError, getHealth, getPublicApiBaseUrl } from "@/lib/api";
import type {
  ApiFailure,
  ApiSuccess,
  HealthChecks,
  HealthData,
  HealthCheckStatus,
} from "@/types/api";

const CHECK_LABELS: Record<keyof HealthChecks, string> = {
  database: "MySQL database",
  redis: "Redis cache",
};

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-10 px-6 py-16">
      <header className="space-y-3">
        <p className="text-sm font-medium tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
          Release v0.1.0 - Foundation
        </p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          AngkorStore
        </h1>
        <p className="max-w-xl text-lg text-zinc-600 dark:text-zinc-400">
          B2C e-commerce website for Cambodia. The store features arrive in
          later releases.
        </p>
      </header>

      <Suspense fallback={<HealthCardSkeleton />}>
        <HealthCard />
      </Suspense>

      <footer className="text-sm text-zinc-500 dark:text-zinc-500">
        API base URL: <code className="font-mono">{getPublicApiBaseUrl()}</code>
      </footer>
    </main>
  );
}

async function HealthCard() {
  await connection();

  let response: ApiSuccess<HealthData> | null = null;
  let failure: ApiFailure | null = null;
  let errorMessage: string | null = null;

  try {
    response = await getHealth();
  } catch (error) {
    if (error instanceof ApiError) {
      errorMessage = error.message;
      failure = error.body;
    } else {
      errorMessage = "An unexpected error stopped the health check.";
    }
  }

  if (response === null) {
    return (
      <HealthErrorCard
        message={errorMessage ?? "Unknown error."}
        checks={readHealthChecks(failure)}
      />
    );
  }

  const isHealthy = response.data.status === "ok";

  return (
    <section
      aria-live="polite"
      className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <HealthHeader healthy={isHealthy} />
      <CheckList checks={response.data.checks} />
      <p className="mt-5 text-xs text-zinc-500 dark:text-zinc-500">
        Checked at {response.meta.timestamp}
      </p>
    </section>
  );
}

function HealthHeader({ healthy }: { healthy: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h2 className="text-lg font-semibold">API health</h2>
      <span
        className={
          healthy
            ? "rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
            : "rounded-full bg-red-100 px-3 py-1 text-sm font-semibold text-red-800 dark:bg-red-500/15 dark:text-red-300"
        }
      >
        {healthy ? "OK" : "Unavailable"}
      </span>
    </div>
  );
}

function CheckList({ checks }: { checks: HealthChecks }) {
  return (
    <ul className="mt-5 space-y-2">
      {(Object.keys(CHECK_LABELS) as (keyof HealthChecks)[]).map((key) => {
        const passed = checks[key] === "ok";

        return (
          <li
            key={key}
            className="flex items-center justify-between gap-4 text-sm"
          >
            <span className="text-zinc-600 dark:text-zinc-400">
              {CHECK_LABELS[key]}
            </span>
            <span
              className={
                passed
                  ? "font-medium text-emerald-700 dark:text-emerald-400"
                  : "font-medium text-red-700 dark:text-red-400"
              }
            >
              {passed ? "OK" : "Failed"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function HealthErrorCard({
  message,
  checks,
}: {
  message: string;
  checks: HealthChecks | null;
}) {
  return (
    <section
      aria-live="polite"
      className="rounded-xl border border-red-200 bg-red-50 p-6 dark:border-red-900 dark:bg-red-950/40"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">API health</h2>
        <span className="rounded-full bg-red-100 px-3 py-1 text-sm font-semibold text-red-800 dark:bg-red-500/15 dark:text-red-300">
          Unavailable
        </span>
      </div>
      <p className="mt-4 text-sm text-red-800 dark:text-red-300">{message}</p>
      {checks ? <CheckList checks={checks} /> : null}
    </section>
  );
}

function readHealthChecks(failure: ApiFailure | null): HealthChecks | null {
  const details = failure?.error.details;

  if (
    details === null ||
    details === undefined ||
    typeof details !== "object" ||
    !("checks" in details)
  ) {
    return null;
  }

  const checks = details.checks;

  if (
    typeof checks === "object" &&
    checks !== null &&
    "database" in checks &&
    "redis" in checks &&
    isHealthCheckStatus(checks.database) &&
    isHealthCheckStatus(checks.redis)
  ) {
    return { database: checks.database, redis: checks.redis };
  }

  return null;
}

function isHealthCheckStatus(value: unknown): value is HealthCheckStatus {
  return value === "ok" || value === "failed";
}

function HealthCardSkeleton() {
  return (
    <section
      aria-busy="true"
      className="animate-pulse rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="h-5 w-32 rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="mt-5 space-y-2">
        <div className="h-4 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-4 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
      </div>
      <span className="sr-only">Loading API health</span>
    </section>
  );
}

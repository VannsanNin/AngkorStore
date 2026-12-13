# API response format

Every endpoint under `/api/v1` returns JSON with the same envelope. Clients only
need to handle four cases: success, error, validation failure and pagination.

- **Base URL:** `/api/v1`
- **Content type:** `application/json`
- **Timestamps:** ISO 8601 with offset, for example `2026-12-13T01:00:00+00:00`
- **Versioning:** the major version lives in the URL. Breaking changes create a
  new prefix such as `/api/v2`.
- **Implementation:** `backend/app/Http/Responses/ApiResponse.php` builds the
  payloads and `backend/bootstrap/app.php` maps exceptions.
- **TypeScript types:** `frontend/src/types/api.ts`.

## Success

```json
{
  "success": true,
  "data": {
    "id": 1
  },
  "meta": {
    "timestamp": "2026-12-13T01:00:00+00:00"
  }
}
```

- `success` is always `true`.
- `data` is the endpoint payload. It may be an object, an array or `null`.
- `meta.timestamp` is always present.
- `links` is present only for paginated responses.

## Error

```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "The requested endpoint was not found.",
    "details": null
  },
  "meta": {
    "timestamp": "2026-12-13T01:00:00+00:00"
  }
}
```

- `success` is always `false`.
- `error.code` is stable and safe to branch on.
- `error.message` is human-readable and may change.
- `error.details` is always present. It is `null` when there is no extra
  context, and an object otherwise.

## Validation error

Validation failures return HTTP `422` and put field messages under
`error.details`.

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "The given data was invalid.",
    "details": {
      "email": ["The email field is required."],
      "phone": ["The phone field must be a valid phone number."]
    }
  },
  "meta": {
    "timestamp": "2026-12-13T01:00:00+00:00"
  }
}
```

Each key in `details` is a field name and each value is a list of messages.

## Pagination

Paginated list endpoints keep `data` as a plain array and add
`meta.pagination` plus navigation `links`.

```json
{
  "success": true,
  "data": [
    { "id": 1 },
    { "id": 2 }
  ],
  "meta": {
    "timestamp": "2026-12-13T01:00:00+00:00",
    "pagination": {
      "current_page": 1,
      "per_page": 2,
      "total": 5,
      "last_page": 3,
      "from": 1,
      "to": 2
    }
  },
  "links": {
    "first": "http://localhost:8001/api/v1/products?page=1",
    "prev": null,
    "next": "http://localhost:8001/api/v1/products?page=2",
    "last": "http://localhost:8001/api/v1/products?page=3"
  }
}
```

- `meta.pagination.from` and `to` are `null` for an empty page.
- `links.prev` and `links.next` are `null` at the edges of the result set.
- List endpoints accept `page` and `per_page` query parameters.

## HTTP status codes and error codes

| HTTP | `error.code` | When |
| --- | --- | --- |
| 400 | `HTTP_ERROR` | Generic bad request raised as an HTTP exception |
| 401 | `UNAUTHENTICATED` | Authentication is missing or invalid |
| 403 | `FORBIDDEN` | The authenticated user may not perform the action |
| 404 | `NOT_FOUND` | Unknown endpoint or missing model |
| 405 | `METHOD_NOT_ALLOWED` | The route exists but not for this HTTP method |
| 422 | `VALIDATION_FAILED` | Form request or `$request->validate()` failed |
| 429 | `TOO_MANY_REQUESTS` | Rate limit exceeded; `details.retry_after` may be set |
| 500 | `SERVER_ERROR` | Unexpected exception; details are never leaked |
| 503 | `SERVICE_UNAVAILABLE` | A dependency such as MySQL or Redis is down |

Other HTTP exceptions, such as `409`, keep their status and use
`HTTP_ERROR`.

## Health endpoint

`GET /api/v1/health` checks MySQL and Redis. It returns `200` when both are
healthy and `503` when at least one check fails.

Success:

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "checks": {
      "database": "ok",
      "redis": "ok"
    }
  },
  "meta": {
    "timestamp": "2026-12-13T01:00:00+00:00"
  }
}
```

Failure:

```json
{
  "success": false,
  "error": {
    "code": "SERVICE_UNAVAILABLE",
    "message": "One or more dependencies are unavailable.",
    "details": {
      "checks": {
        "database": "ok",
        "redis": "failed"
      }
    }
  },
  "meta": {
    "timestamp": "2026-12-13T01:00:00+00:00"
  }
}
```

## Client usage

The frontend client in `frontend/src/lib/api.ts` parses the envelope and throws
an `ApiError` for failed responses:

```ts
import { ApiError, apiGet } from "@/lib/api";

try {
  const response = await apiGet<{ id: number }>("/products/1");
  console.log(response.data.id);
} catch (error) {
  if (error instanceof ApiError) {
    console.error(error.status, error.code, error.details);
  }
}
```

`ApiError` exposes `status`, `code`, `details` and the raw `body` so callers can
handle validation messages and dependency failures.

## Tests

The contract is covered by:

- `backend/tests/Feature/HealthTest.php` - health success and failure
- `backend/tests/Feature/ApiErrorResponseTest.php` - 404, 405, 422 and 500
- `backend/tests/Unit/ApiResponseTest.php` - success, error and pagination
  envelopes

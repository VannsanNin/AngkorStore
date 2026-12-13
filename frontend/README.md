# AngkorStore frontend

Next.js App Router frontend for AngkorStore.

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. The home page shows the status of
`GET /api/v1/health` from the Laravel backend.

## Environment

| Variable              | Use                                  |
| --------------------- | ------------------------------------ |
| `NEXT_PUBLIC_API_URL` | API URL used by the browser          |
| `API_URL`             | API URL used by server-side requests |

Inside Docker Compose, `API_URL` is `http://backend:8000/api/v1`.

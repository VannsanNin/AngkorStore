# AngkorStore API

Laravel REST API for AngkorStore. All endpoints live under `/api/v1`.

## Setup

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan serve
```

The default `.env.example` uses MySQL on `127.0.0.1`. Inside Docker Compose the
database host is `mysql` and the Redis host is `redis`.

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/v1/health` | Checks the API, MySQL and Redis |

The health endpoint returns HTTP 200 when every check passes and HTTP 503 when
one or more checks fail.

## Commands

```bash
php artisan test      # run the test suite
./vendor/bin/pint     # format PHP code
composer analyse      # static analysis (added in a later task)
```

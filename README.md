# AngkorStore

[![Backend CI](https://github.com/VannsanNin/AngkorStore/actions/workflows/backend.yml/badge.svg?branch=develop)](https://github.com/VannsanNin/AngkorStore/actions/workflows/backend.yml)
[![Frontend CI](https://github.com/VannsanNin/AngkorStore/actions/workflows/frontend.yml/badge.svg?branch=develop)](https://github.com/VannsanNin/AngkorStore/actions/workflows/frontend.yml)

AngkorStore is a B2C e-commerce website for Cambodia.

This repository contains release **v0.1.0 (Foundation)**. It provides the project
skeleton only. There are no business features yet.

## Stack

| Part | Technology |
| --- | --- |
| Backend | Laravel 13 REST API (PHP 8.4) |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| Database | MySQL 8.4 |
| Cache and queues | Redis 7 |
| Local mail | Mailpit |
| Local environment | Docker Compose |
| CI | GitHub Actions |

## Repository structure

```
.
├── backend/     Laravel REST API
├── frontend/    Next.js web application
├── docs/        Database, API and project documentation
└── docker-compose.yml
```

## Requirements

- Docker with Docker Compose v2 or newer
- Git

Node.js, PHP, Composer and MySQL are not needed for the Docker setup.

## Quick start

1. Clone the repository and go into its folder:

   ```bash
   git clone https://github.com/VannsanNin/AngkorStore.git
   cd AngkorStore
   ```

2. Start the stack:

   ```bash
   docker compose up --build
   ```

3. Open the services:

   | Service | URL |
   | --- | --- |
   | Frontend | http://localhost:3000 |
   | API | http://localhost:8001/api/v1 |
   | API health | http://localhost:8001/api/v1/health |
   | Mailpit | http://localhost:8025 |
   | MySQL | `localhost:3307` |
   | Redis | `localhost:6379` |

The home page of the frontend shows the API health status.

Host ports 8001 (API) and 3307 (MySQL) avoid common clashes with local
services. If another service uses a port, change the left side of the mapping
in `docker-compose.yml`.

To stop the stack, press `Ctrl+C` or run `docker compose down`. Add `-v` to
remove the database and Redis volumes.

## Local development without Docker

Backend:

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan serve
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

## Documentation

- [docs/api.md](docs/api.md) - API response format
- [docs/database.md](docs/database.md) - database design and ERD

## Continuous integration

GitHub Actions runs on every pull request and on every push to `develop` and
`main`.

- **Backend CI** (`backend.yml`): installs PHP 8.4 and Composer dependencies,
  checks MySQL and Redis connectivity, runs migrations, then Pint, Larastan
  and PHPUnit.
- **Frontend CI** (`frontend.yml`): installs Node.js 24 and npm dependencies,
  then runs ESLint, Prettier check, TypeScript type checking and the Next.js
  production build.

## Git workflow

- `main` is the release branch. `develop` is the integration branch.
- Make one branch per task, from `develop`.
- Use [Conventional Commits](https://www.conventionalcommits.org/).
- Open a pull request into `develop` and wait for CI to pass.

Git hooks check staged files and the commit message. Install them once with:

```bash
npm install
```

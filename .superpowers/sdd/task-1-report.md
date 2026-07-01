# Task 1 Report: Laravel project + Docker + Postgres + Git

## What was implemented

1. Laravel 11 project created via `composer create-project laravel/laravel . --prefer-dist`
2. Laravel Sail installed (`composer require laravel/sail --dev`)
3. `compose.yaml` configured with only `laravel.test` and `pgsql` services
4. `.env` configured: `DB_CONNECTION=pgsql`, `DB_DATABASE=convocatorias`, `DB_USERNAME=sail`, `APP_PORT=8082`, `APP_URL=http://localhost:8082`, `FORWARD_DB_PORT=5433`
5. DNS fixed in `compose.yaml` — added `dns: [127.0.0.11, 8.8.8.8]` for laravel.test (host uses systemd-resolved at 127.0.0.53 which doesn't work inside Docker)
6. Docker containers started successfully (laravel.test + pgsql)
7. Laravel migrations ran successfully (users, cache, jobs tables created)
8. HTTP endpoint responds with 200 at `http://localhost:8082`
9. Git repo initialized and committed (`b44cfaf`)

## Issues encountered & resolved

1. **systemd-resolved DNS**: Container inherited host's `127.0.0.53` DNS which doesn't work inside Docker. Fixed by adding explicit `dns` config to compose.yaml.
2. **Port 5432 occupied**: Host already has PostgreSQL on 5432. Fixed by setting `FORWARD_DB_PORT=5433` in .env.
3. **Ports 8080-8081 occupied**: Host has services on both ports. Fixed by using `APP_PORT=8082`.

## Test results

- Default Laravel test suite (Pest) available but not yet run — no custom tests in this task
- HTTP health check: `curl localhost:8082` returns 200 OK
- Migrations: all 3 default migrations created successfully

## Commit

`b44cfaf chore: laravel 11 + sail + postgres boilerplate` — 89 files

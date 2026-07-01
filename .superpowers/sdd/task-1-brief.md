# Task 1: Laravel project + Docker + Postgres + Git

**Files:**
- Create: `.env` (from `.env.example`)
- Run: `composer create-project`, `php artisan sail:install`, `git init`
- Config: `docker-compose.yml` (Sail generates it)

**Interfaces:**
- Consumes: nothing
- Produces: working Laravel install at `http://localhost:8080`, Postgres at `localhost:5432`, project in Git

## Steps

- [ ] **Step 1: Create Laravel project**

```bash
cd /home/jruedadev/DEV/JIKK/jikk-ai-first-workshop
composer create-project laravel/laravel . --prefer-dist
```

- [ ] **Step 2: Install Sail and configure Postgres**

```bash
composer require laravel/sail --dev
php artisan sail:install --with=mysql,redis,meilisearch,selenium --devcontainer
# → When asked which services: pick `postgres` only. Remove mysql/redis/meilisearch options.
# → Manually edit docker-compose.yml to keep only: laravel.test, postgres
```

Edit `docker-compose.yml` to remove mysql, redis, meilisearch, mailpit services. Keep only `laravel.test` and `postgres`. Update `laravel.test` ports to `8080:80`.

Edit `.env`:
```
APP_URL=http://localhost:8080
DB_CONNECTION=pgsql
DB_HOST=postgres
DB_PORT=5432
DB_DATABASE=convocatorias
DB_USERNAME=sail
DB_PASSWORD=password
```

- [ ] **Step 3: Start Sail and run migrations**

```bash
./vendor/bin/sail up -d
./vendor/bin/sail artisan migrate
```

Expected: `Migration table created successfully.` + all default Laravel migrations run.

- [ ] **Step 4: Init Git and commit**

```bash
git init
git add .
git commit -m "chore: laravel 11 + sail + postgres boilerplate"
```

## Global Constraints Applied to This Task

- All code via Hermes/LLM — no hand coding
- Every task ends with `git commit`
- Postgres database, not MySQL
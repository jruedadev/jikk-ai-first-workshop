# Task 2: Install tymon/jwt-auth + configure JWT auth

**Global constraints:**
- TDD: write [truncated]
- All commands run via `./vendor/bin/sail` (Sail is already up) or `docker compose exec -T laravel.test`
- Working directory: /home/jruedadev/DEV/JIKK/jikk-ai-first-workshop

**Files:**
- Modify: `config/app.php` (provider/alias if needed)
- Modify: `config/auth.php` (set jwt guard)
- Create: `config/jwt.php` (after publish)
- Modify: `app/Models/User.php` (JWTSubject interface)
- Create: `app/Http/Controllers/Api/AuthController.php`
- Create: `app/Http/Requests/Auth/RegisterRequest.php`
- Create: `app/Http/Requests/Auth/LoginRequest.php`
- Modify: `routes/api.php`
- Create: `tests/Feature/AuthTest.php`

**Interfaces:**
- Consumes: `app/Models/User` — extend with JWT Subject interface
- Produces:
  - `POST /api/auth/register` → `{access_token, token_type, expires_in, user: {id, name, email}}` (201)
  - `POST /api/auth/login` → same response (200)
  - `POST /api/auth/logout` → `{message}` (requires Bearer token)
  - `GET /api/auth/me` → `{id, name, email, created_at}` (requires Bearer token)

**Steps:**
1. Install tymon/jwt-auth: `./vendor/bin/sail composer require tymon/jwt-auth`
2. Publish config: `./vendor/bin/sail artisan vendor:publish --provider="Tymon\JWTAuth\Providers\LaravelServiceProvider"`
3. Generate JWT secret: `./vendor/bin/sail artisan jwt:secret`
4. Update User model to implement JWTSubject (getJWTIdentifier, getJWTCustomClaims)
5. Configure auth guards: api guard uses jwt driver
6. Write tests FIRST: `tests/Feature/AuthTest.php` (register, login, me, invalid creds, weak password) — run and verify they FAIL
7. Create RegisterRequest (name, email, password min:8 confirmed, unique:users)
8. Create LoginRequest (email, password)
9. Create AuthController (register, login, me, logout)
10. Register routes: POST register/login (public), POST logout + GET me (auth:api)
11. Run tests: all 5 should PASS
12. Commit: `feat: JWT auth with register, login, logout, me`
# Task 2 Report: JWT Auth (tymon) + AuthController + tests

**Status: DONE**

## What was implemented

- Installed `tymon/jwt-auth` via Composer
- Installed `pestphp/pest` and `pestphp/pest-plugin-laravel` for testing
- Published JWT config (`config/jwt.php`) and generated `JWT_SECRET` in `.env`
- AuthController (Api\AuthController):
  - `register()` — creates user, returns JWT + user data (201)
  - `login()` — validates credentials, returns JWT + user data (200 / 401)
  - `me()` — returns authenticated user profile (requires auth:api middleware)
  - `logout()` — invalidates token (requires auth:api middleware)
- FormRequest validation:
  - `RegisterRequest`: name required, email unique+valid, password min:8 confirmed
  - `LoginRequest`: email required+valid, password required
- Updated `config/auth.php`: default guard → `api` (JWT driver)
- Updated `User` model: implements `Tymon\JWTAuth\Contracts\JWTSubject`
- Added `api:` route loading in `bootstrap/app.php`
- Registered auth routes in `routes/api.php`

## Tests (5/5 passing)

| Test | Result |
|------|--------|
| registers a user and returns jwt | PASS |
| logs in with valid credentials | PASS |
| returns authenticated user | PASS |
| rejects invalid credentials | PASS |
| rejects weak password | PASS |

## Files changed

```
app/Http/Controllers/Api/AuthController.php   (new)
app/Http/Requests/Auth/RegisterRequest.php    (new)
app/Http/Requests/Auth/LoginRequest.php       (new)
app/Models/User.php                            (modified: JWTSubject)
config/auth.php                                (modified: jwt guard, api default)
config/jwt.php                                 (new)
bootstrap/app.php                              (modified: api routing)
routes/api.php                                 (new)
tests/Feature/AuthTest.php                     (new)
tests/Pest.php                                 (new)
composer.json                                  (modified: deps)
.env                                           (modified: JWT_SECRET)
```

## Issues encountered

1. **Subagent slowness**: dispatched a subagent that installed tymon but didn't complete the task in 30+ min. Took over directly.
2. **Pest not installed**: the Laravel boilerplate had PHPUnit but not Pest. Installed `pestphp/pest` and `pestphp/pest-plugin-laravel`.
3. **Pest v4 API conflict**: started with Pest closure-based tests using `$this->postJson()` → doesn't work in Pest v4 closures. Switched to class-based tests extending `Tests\TestCase`.
4. **api.php not loaded**: `bootstrap/app.php` only loaded web + commands routes. Added `api: __DIR__.'/../routes/api.php'`.
5. **Subagent race condition**: the dispatched subagent was still writing files (AuthTest.php) concurrently. Overwrote with correct version.

## Commit

`d880710` — feat: JWT auth — tymon/jwt-auth + AuthController + tests (task 2)

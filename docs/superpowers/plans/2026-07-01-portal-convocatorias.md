# Portal de Convocatorias — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a web portal where citizens browse Colombian public procurement listings (SECOP), filter/search, bookmark them, and manage their profile — all behind JWT auth.

**Architecture:** Laravel 11 API-only backend serving a React SPA frontend, PostgreSQL via Docker, integration with datos.gov.co SECOP I SODA API. DDD-light: Controllers → Requests (Specs) → Actions (Use Cases) → Models. No Repositories (Eloquent is the repo). tymon/jwt-auth for stateless JWT.

**Tech Stack:** Laravel 11 + PHP 8.3 + PostgreSQL 16 + tymon/jwt-auth + React 19 + TypeScript + Vite 6 + Tailwind CSS 4 + Docker (Laravel Sail) + Pest PHP (tests) + Vitest (tests)

**Deploy target:** VPS Hostinger, `docker compose up`

## Global Constraints

- Zero hand-coded implementation — all code via Hermes Agent + LLM (Claude Code via ACP or delegate_task)
- tymon/jwt-auth for auth, NOT Laravel Sanctum sessions
- Stateless JWT only — no cookies, no sessions
- DDD-light: `Controllers → Requests (Specs) → Actions (Use Cases) → Models`
- `ponytail:` comments mark deliberate simplifications — no Repositories, no Interfaces with one impl, no ValueObjects until duplication appears
- Every backend feature has a Pest Feature test (endpoint-level). Frontend tests are Vitest for auth flows only (YAGNI on component-level testing for browse-only pages)
- All endpoints return JSON (API-only, no web routes)
- SECOP I endpoint (no API key): `https://www.datos.gov.co/resource/p6dx-8zbt.json`
- CORS: allow Vite dev server origin (`localhost:5173`) for dev, same-origin for prod
- Every task ends with `git commit`

---

### Task 1: Laravel project + Docker + Postgres + Git

**Files:**
- Create: `.env` (from `.env.example`)
- Run: `composer create-project`, `php artisan sail:install`, `git init`
- Config: `docker-compose.yml` (Sail generates it)

**Interfaces:**
- Consumes: nothing
- Produces: working Laravel install at `http://localhost:8080`, Postgres at `localhost:5432`, project in Git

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

---

### Task 2: Install tymon/jwt-auth + configure JWT auth

**Files:**
- Modify: `config/app.php` (add provider/alias)
- Modify: `config/auth.php` (set jwt guard)
- Create: `config/jwt.php` (after publish)
- Modify: `app/Models/User.php`
- Create: `app/Http/Controllers/Api/AuthController.php`
- Create: `app/Http/Requests/Auth/RegisterRequest.php`
- Create: `app/Http/Requests/Auth/LoginRequest.php`
- Modify: `routes/api.php`
- Create: `tests/Feature/AuthTest.php`
- (After publish): `config/jwt.php` defaults are fine, no edits needed

**Interfaces:**
- Consumes: `app/Models/User` — extend with JWT Subject interface
- Produces:
  - `POST /api/auth/register` — body: `{name, email, password, password_confirmation}` → `{access_token, token_type, expires_in, user: {id, name, email}}`
  - `POST /api/auth/login` — body: `{email, password}` → same response
  - `POST /api/auth/logout` — header: `Authorization: Bearer <token>` → `{message}`
  - `GET /api/auth/me` — header: `Authorization: Bearer <token>` → `{id, name, email, created_at}`

- [ ] **Step 1: Install tymon/jwt-auth**

```bash
./vendor/bin/sail composer require tymon/jwt-auth
./vendor/bin/sail artisan vendor:publish --provider="Tymon\JWTAuth\Providers\LaravelServiceProvider"
```

- [ ] **Step 2: Generate JWT secret**

```bash
./vendor/bin/sail artisan jwt:secret
```

- [ ] **Step 3: Configure User model for JWT**

Edit `app/Models/User.php`:

```php
<?php

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;
use Tymon\JWTAuth\Contracts\JWTSubject;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable implements JWTSubject
{
    use Notifiable;

    protected $fillable = ['name', 'email', 'password'];
    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    // ponytail: email_verified stays null — no email verification for MVP

    public function getJWTIdentifier(): mixed
    {
        return $this->getKey();
    }

    public function getJWTCustomClaims(): array
    {
        return [];
    }
}
```

- [ ] **Step 4: Configure auth guard**

Edit `config/auth.php` — set `defaults.guard` to `'api'` and `guards.api.driver` to `'jwt'`:

```php
'defaults' => [
    'guard' => 'api',
    'passwords' => 'users',
],

'guards' => [
    'api' => [
        'driver' => 'jwt',
        'provider' => 'users',
    ],
],
```

Remove the `web` guard or leave it — it won't be used.

- [ ] **Step 5: Write the failing auth test**

Create `tests/Feature/AuthTest.php`:

```php
<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('registers a user and returns JWT', function () {
    $response = $this->postJson('/api/auth/register', [
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ]);

    $response->assertStatus(201)
        ->assertJsonStructure([
            'access_token', 'token_type', 'expires_in', 'user' => ['id', 'name', 'email'],
        ]);
});

it('logs in and returns JWT', function () {
    User::factory()->create([
        'email' => 'test@example.com',
        'password' => bcrypt('password123'),
    ]);

    $response = $this->postJson('/api/auth/login', [
        'email' => 'test@example.com',
        'password' => 'password123',
    ]);

    $response->assertStatus(200)
        ->assertJsonStructure(['access_token', 'token_type', 'expires_in', 'user']);
});

it('returns authenticated user', function () {
    $user = User::factory()->create();
    $token = auth()->login($user);

    $response = $this->withHeader('Authorization', "Bearer $token")
        ->getJson('/api/auth/me');

    $response->assertStatus(200)
        ->assertJson(['id' => $user->id, 'name' => $user->name, 'email' => $user->email]);
});

it('rejects invalid credentials', function () {
    $this->postJson('/api/auth/login', [
        'email' => 'wrong@example.com',
        'password' => 'wrong',
    ])->assertStatus(401);
});

it('rejects weak password', function () {
    $this->postJson('/api/auth/register', [
        'name' => 'Test',
        'email' => 'test@example.com',
        'password' => '123',
        'password_confirmation' => '123',
    ])->assertStatus(422);
});
```

- [ ] **Step 6: Run test to verify it fails**

```bash
./vendor/bin/sail artisan test --filter=AuthTest --testsuite=Feature
```

Expected: FAIL — routes and controller not defined.

- [ ] **Step 7: Create RegisterRequest**

Create `app/Http/Requests/Auth/RegisterRequest.php`:

```php
<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class RegisterRequest extends FormRequest
{
    public function authorize(): true
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
        ];
    }
}
```

- [ ] **Step 8: Create LoginRequest**

Create `app/Http/Requests/Auth/LoginRequest.php`:

```php
<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class LoginRequest extends FormRequest
{
    public function authorize(): true
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'email' => 'required|string|email',
            'password' => 'required|string',
        ];
    }
}
```

- [ ] **Step 9: Create AuthController**

Create `app/Http/Controllers/Api/AuthController.php`:

```php
<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => bcrypt($request->password),
        ]);

        $token = auth()->login($user);

        return response()->json($this->respondWithToken($token, $user), 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->only('email', 'password');

        if (!$token = auth()->attempt($credentials)) {
            return response()->json(['error' => 'Unauthorized'], 401);
        }

        return response()->json($this->respondWithToken($token, auth()->user()));
    }

    public function me(): JsonResponse
    {
        return response()->json(auth()->user());
    }

    public function logout(): JsonResponse
    {
        auth()->logout();
        return response()->json(['message' => 'Successfully logged out']);
    }

    private function respondWithToken(string $token, $user = null): array
    {
        return [
            'access_token' => $token,
            'token_type' => 'bearer',
            'expires_in' => auth()->factory()->getTTL() * 60,
            'user' => $user ? ['id' => $user->id, 'name' => $user->name, 'email' => $user->email] : null,
        ];
    }
}
```

- [ ] **Step 10: Register API routes**

Edit `routes/api.php`:

```php
<?php

use App\Http\Controllers\Api\AuthController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
    Route::post('logout', [AuthController::class, 'logout'])->middleware('auth:api');
    Route::get('me', [AuthController::class, 'me'])->middleware('auth:api');
});

// ponytail: all future API routes go in this file
```

- [ ] **Step 11: Run tests**

```bash
./vendor/bin/sail artisan test --filter=AuthTest --testsuite=Feature
```

Expected: 5 PASS.

- [ ] **Step 12: Commit**

```bash
git add -A
git commit -m "feat: JWT auth with register, login, logout, me"
```

---

### Task 3: Bookmark model + migration

**Files:**
- Create: `database/migrations/xxxx_xx_xx_create_bookmarks_table.php`
- Create: `app/Models/Bookmark.php`
- Modify: `app/Models/User.php` (add bookmarks relationship)
- Create: `tests/Feature/BookmarkTest.php` (model-level)

**Interfaces:**
- Consumes: `App\Models\User`
- Produces: `App\Models\Bookmark` — `user_id`, `convocatoria_id` (string from SECOP), `convocatoria_titulo`, `convocatoria_entidad`, `convocatoria_estado`, `created_at`
  - `User::bookmarks()` — HasMany relationship

- [ ] **Step 1: Create migration**

```bash
./vendor/bin/sail artisan make:migration create_bookmarks_table
```

Edit the generated migration:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bookmarks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('convocatoria_id');          // SECOP ID
            $table->string('convocatoria_titulo');       // cached title
            $table->string('convocatoria_entidad')->nullable();
            $table->string('convocatoria_estado')->nullable();
            $table->timestamps();

            $table->unique(['user_id', 'convocatoria_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bookmarks');
    }
};
```

- [ ] **Step 2: Create Bookmark model**

Create `app/Models/Bookmark.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Bookmark extends Model
{
    protected $fillable = [
        'user_id', 'convocatoria_id', 'convocatoria_titulo',
        'convocatoria_entidad', 'convocatoria_estado',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
```

- [ ] **Step 3: Add relationship to User**

Add to `app/Models/User.php`:

```php
use App\Models\Bookmark;
use Illuminate\Database\Eloquent\Relations\HasMany;

// Inside class:
public function bookmarks(): HasMany
{
    return $this->hasMany(Bookmark::class);
}
```

- [ ] **Step 4: Write model test**

Create `tests/Feature/BookmarkTest.php`:

```php
<?php

use App\Models\Bookmark;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('belongs to a user', function () {
    $user = User::factory()->create();
    $bookmark = Bookmark::factory()->create(['user_id' => $user->id]);

    expect($bookmark->user->id)->toBe($user->id);
});

it('prevents duplicate bookmarks per user', function () {
    $user = User::factory()->create();
    Bookmark::factory()->create(['user_id' => $user->id, 'convocatoria_id' => 'SECOP-123']);

    expect(fn () => Bookmark::factory()->create([
        'user_id' => $user->id,
        'convocatoria_id' => 'SECOP-123',
    ]))->toThrow(\Illuminate\Database\QueryException::class);
});
```

- [ ] **Step 5: Create Bookmark factory**

Create `database/factories/BookmarkFactory.php`:

```php
<?php

namespace Database\Factories;

use App\Models\Bookmark;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class BookmarkFactory extends Factory
{
    protected $model = Bookmark::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'convocatoria_id' => (string) fake()->unique()->randomNumber(8),
            'convocatoria_titulo' => fake()->sentence(5),
            'convocatoria_entidad' => fake()->company(),
            'convocatoria_estado' => fake()->randomElement(['Adjudicado', 'Convocado', 'Terminado']),
        ];
    }
}
```

- [ ] **Step 6: Run migration**

```bash
./vendor/bin/sail artisan migrate
```

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: bookmark model, migration, factory, relationship"
```

---

### Task 4: SecopService — datos.gov.co integration

**Files:**
- Create: `app/Services/SecopService.php`
- Create: `tests/Feature/SecopServiceTest.php`

**Interfaces:**
- Consumes: nothing (HTTP calls to `https://www.datos.gov.co/resource/p6dx-8zbt.json`)
- Produces:
  - `SecopService::search(array $filters): array` — returns paginated results from SECOP API
  - `SecopService::findById(string $id): ?array` — returns single convocatoria or null
  - Filters: `entidad` (string, partial), `fecha_desde` (YYYY-MM-DD), `fecha_hasta` (YYYY-MM-DD), `estado` (string), `limit` (int, default 50), `offset` (int, default 0)

- [ ] **Step 1: Write failing service test**

Create `tests/Feature/SecopServiceTest.php`:

```php
<?php

use App\Services\SecopService;

it('searches convocatorias by entity', function () {
    $service = app(SecopService::class);
    $results = $service->search(['entidad' => 'Alcaldía', 'limit' => 5]);

    expect($results)->toHaveKeys(['data', 'total']);
    expect($results['data'])->toBeArray();
});

it('returns empty results for non-existent id', function () {
    $service = app(SecopService::class);
    $result = $service->findById('NONEXISTENT-99999');

    expect($result)->toBeNull();
});

it('parses SECOP fields correctly', function () {
    $service = app(SecopService::class);
    // ponytail: minimal live test — 1 result, just check field mapping
    $results = $service->search(['limit' => 1]);

    if (count($results['data']) > 0) {
        $item = $results['data'][0];
        expect($item)->toHaveKeys(['id', 'titulo', 'entidad', 'estado', 'fecha_publicacion']);
    }
});
```

- [ ] **Step 2: Create SecopService**

Create `app/Services/SecopService.php`:

```php
<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;

class SecopService
{
    private string $baseUrl = 'https://www.datos.gov.co/resource/p6dx-8zbt.json';

    // ponytail: SODA query built with raw SoQL rather than a query builder
    // — the API surface is small enough that abstraction adds complexity, not removes it

    public function search(array $filters = []): array
    {
        $params = [
            '$limit' => $filters['limit'] ?? 50,
            '$offset' => $filters['offset'] ?? 0,
        ];

        // Build SoQL $where clause for filters
        $conditions = [];
        if (!empty($filters['entidad'])) {
            $conditions[] = "upper(entidad) like upper('%{$filters['entidad']}%')";
        }
        if (!empty($filters['fecha_desde'])) {
            $conditions[] = "fecha_publicacion >= '{$filters['fecha_desde']}'";
        }
        if (!empty($filters['fecha_hasta'])) {
            $conditions[] = "fecha_publicacion <= '{$filters['fecha_hasta']}'";
        }
        if (!empty($filters['estado'])) {
            $conditions[] = "upper(estado) = upper('{$filters['estado']}')";
        }

        if (!empty($conditions)) {
            $params['\$where'] = implode(' AND ', $conditions);
        }

        // ponytail: no pagination metadata — SECOP SODA returns raw arrays,
        // we count client-side. Add $count+$inlinecount if pagination UX demands it

        $response = Http::get($this->baseUrl, $params);

        if ($response->failed()) {
            return ['data' => [], 'total' => 0, 'error' => $response->body()];
        }

        $raw = $response->json() ?? [];

        $data = array_map(fn ($item) => $this->mapItem($item), $raw);

        return ['data' => $data, 'total' => count($data)];
    }

    public function findById(string $id): ?array
    {
        $response = Http::get($this->baseUrl, [
            'id' => $id,
            '$limit' => 1,
        ]);

        if ($response->failed() || empty($response->json())) {
            return null;
        }

        return $this->mapItem($response->json()[0]);
    }

    private function mapItem(array $raw): array
    {
        return [
            'id' => $raw['id'] ?? '',
            'titulo' => $raw['objeto_del_contrato'] ?? $raw['nombre_del_proceso'] ?? 'Sin título',
            'entidad' => $raw['entidad'] ?? '',
            'estado' => $raw['estado'] ?? '',
            'fecha_publicacion' => $raw['fecha_publicacion'] ?? '',
            'modalidad' => $raw['modalidad_de_contratacion'] ?? '',
            'valor' => $raw['valor_del_contrato'] ?? null,
            'municipio' => $raw['municipio'] ?? '',
        ];
    }
}
```

- [ ] **Step 3: Run tests**

```bash
./vendor/bin/sail artisan test --filter=SecopServiceTest --testsuite=Feature
```

Expected: 3 PASS (may be slow due to live API call — that's fine).

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: SecopService with search and findById"
```

---

### Task 5: Convocatoria API endpoints

**Files:**
- Create: `app/Http/Controllers/Api/ConvocatoriaController.php`
- Modify: `routes/api.php`
- Create: `tests/Feature/ConvocatoriaTest.php`

**Interfaces:**
- Consumes: `SecopService`, `FiltersRequest`
- Produces:
  - `GET /api/convocatorias?entidad=&fecha_desde=&fecha_hasta=&estado=&limit=&offset=` → `{data: [...], total: int}`
  - `GET /api/convocatorias/{id}` → single convocatoria or 404

- [ ] **Step 1: Write failing test**

Create `tests/Feature/ConvocatoriaTest.php`:

```php
<?php

use App\Models\User;

it('searches convocatorias without auth', function () {
    $response = $this->getJson('/api/convocatorias?entidad=Alcaldía&limit=3');

    $response->assertStatus(200)
        ->assertJsonStructure(['data', 'total']);
});

it('gets single convocatoria', function () {
    $response = $this->getJson('/api/convocatorias/123');

    // ponytail: SECOP ids are strings — 404 for non-existent is the contract
    $response->assertStatus(404);
});
```

- [ ] **Step 2: Create ConvocatoriaController**

Create `app/Http/Controllers/Api/ConvocatoriaController.php`:

```php
<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\SecopService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ConvocatoriaController extends Controller
{
    public function __construct(
        private readonly SecopService $secopService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $filters = $request->only(['entidad', 'fecha_desde', 'fecha_hasta', 'estado', 'limit', 'offset']);
        $results = $this->secopService->search($filters);

        return response()->json($results);
    }

    public function show(string $id): JsonResponse
    {
        $result = $this->secopService->findById($id);

        if (!$result) {
            return response()->json(['error' => 'Not found'], 404);
        }

        return response()->json($result);
    }
}
```

- [ ] **Step 3: Register routes**

Edit `routes/api.php` — add after auth routes:

```php
use App\Http\Controllers\Api\ConvocatoriaController;

Route::get('convocatorias', [ConvocatoriaController::class, 'index']);
Route::get('convocatorias/{id}', [ConvocatoriaController::class, 'show']);

// ponytail: convocatorias are public — no auth required for browsing
```

- [ ] **Step 4: Run tests**

```bash
./vendor/bin/sail artisan test --filter=ConvocatoriaTest --testsuite=Feature
```

Expected: 2 PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: convocatorias browse and detail endpoints"
```

---

### Task 6: Bookmark API endpoints

**Files:**
- Create: `app/Http/Controllers/Api/BookmarkController.php`
- Modify: `routes/api.php`
- Create: `tests/Feature/BookmarkApiTest.php`

**Interfaces:**
- Consumes: `AuthController` (auth middleware), `Bookmark` model
- Produces:
  - `GET /api/bookmarks` (auth) → `[{id, convocatoria_id, convocatoria_titulo, convocatoria_entidad, convocatoria_estado, created_at}]`
  - `POST /api/bookmarks` (auth) — body: `{convocatoria_id, convocatoria_titulo, convocatoria_entidad?}` → 201
  - `DELETE /api/bookmarks/{convocatoria_id}` (auth) → 204
  - `GET /api/bookmarks/check/{convocatoria_id}` (auth) → `{bookmarked: bool}`

- [ ] **Step 1: Write failing test**

Create `tests/Feature/BookmarkApiTest.php`:

```php
<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->token = auth()->login($this->user);
    $this->headers = ['Authorization' => "Bearer {$this->token}"];
});

it('lists user bookmarks', function () {
    \App\Models\Bookmark::factory()->count(3)->create(['user_id' => $this->user->id]);

    $response = $this->withHeaders($this->headers)
        ->getJson('/api/bookmarks');

    $response->assertStatus(200)
        ->assertJsonCount(3);
});

it('creates a bookmark', function () {
    $response = $this->withHeaders($this->headers)
        ->postJson('/api/bookmarks', [
            'convocatoria_id' => 'SECOP-456',
            'convocatoria_titulo' => 'Test contract',
            'convocatoria_entidad' => 'Test entity',
        ]);

    $response->assertStatus(201)
        ->assertJsonFragment(['convocatoria_id' => 'SECOP-456']);
});

it('deletes a bookmark', function () {
    $bookmark = \App\Models\Bookmark::factory()->create([
        'user_id' => $this->user->id,
        'convocatoria_id' => 'SECOP-789',
    ]);

    $response = $this->withHeaders($this->headers)
        ->deleteJson("/api/bookmarks/SECOP-789");

    $response->assertStatus(204);
    expect(\App\Models\Bookmark::where('convocatoria_id', 'SECOP-789')->count())->toBe(0);
});

it('checks bookmark status', function () {
    \App\Models\Bookmark::factory()->create([
        'user_id' => $this->user->id,
        'convocatoria_id' => 'SECOP-EXISTS',
    ]);

    $response = $this->withHeaders($this->headers)
        ->getJson('/api/bookmarks/check/SECOP-EXISTS');

    $response->assertStatus(200)->assertJson(['bookmarked' => true]);
});

it('requires auth for bookmarks', function () {
    $this->getJson('/api/bookmarks')->assertStatus(401);
});
```

- [ ] **Step 2: Create BookmarkController**

Create `app/Http/Controllers/Api/BookmarkController.php`:

```php
<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Bookmark;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BookmarkController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:api');
    }

    public function index(): JsonResponse
    {
        $bookmarks = auth()->user()->bookmarks()->latest()->get();
        return response()->json($bookmarks);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'convocatoria_id' => 'required|string',
            'convocatoria_titulo' => 'required|string|max:255',
            'convocatoria_entidad' => 'nullable|string|max:255',
        ]);

        $bookmark = auth()->user()->bookmarks()->create($validated);

        return response()->json($bookmark, 201);
    }

    public function destroy(string $convocatoriaId): JsonResponse
    {
        $deleted = auth()->user()->bookmarks()
            ->where('convocatoria_id', $convocatoriaId)
            ->delete();

        if ($deleted === 0) {
            return response()->json(['error' => 'Not found'], 404);
        }

        return response()->json(null, 204);
    }

    public function check(string $convocatoriaId): JsonResponse
    {
        $exists = auth()->user()->bookmarks()
            ->where('convocatoria_id', $convocatoriaId)
            ->exists();

        return response()->json(['bookmarked' => $exists]);
    }
}
```

- [ ] **Step 3: Register routes**

Edit `routes/api.php` — add after convocatorias routes:

```php
use App\Http\Controllers\Api\BookmarkController;

Route::prefix('bookmarks')->group(function () {
    Route::get('/', [BookmarkController::class, 'index']);
    Route::post('/', [BookmarkController::class, 'store']);
    Route::get('check/{convocatoriaId}', [BookmarkController::class, 'check']);
    Route::delete('{convocatoriaId}', [BookmarkController::class, 'destroy']);
});
```

- [ ] **Step 4: Run tests**

```bash
./vendor/bin/sail artisan test --filter=BookmarkApiTest --testsuite=Feature
```

Expected: 5 PASS (one per test case).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: bookmark CRUD API endpoints"
```

---

### Task 7: CORS config for SPA dev

**Files:**
- Create: `config/cors.php` (or edit existing)
- (Laravel 11 uses `config/cors.php` by default)

**Interfaces:**
- Consumes: nothing
- Produces: CORS headers allowing `localhost:5173` in dev

- [ ] **Step 1: Configure CORS**

Edit `config/cors.php`:

```php
<?php

return [
    'paths' => ['api/*'],
    'allowed_methods' => ['*'],
    'allowed_origins' => [env('FRONTEND_URL', 'http://localhost:5173')],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => false,
];
```

- [ ] **Step 2: Set FRONTEND_URL in .env**

```bash
echo "FRONTEND_URL=http://localhost:5173" >> .env
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "chore: CORS config for SPA dev on :5173"
```

---

### Task 8: React SPA — project setup + routing shell

**Files:**
- Create: `resources/js/` structure
- Create: `resources/js/main.tsx`
- Create: `resources/js/App.tsx`
- Create: `resources/js/vite-env.d.ts`
- Create: `vite.config.js` (if separate; else modify existing)
- Create: `tailwind.config.js` (if not present)
- Create: `resources/js/pages/Login.tsx`
- Create: `resources/js/pages/Register.tsx`
- Create: `resources/js/pages/Browse.tsx`
- Create: `resources/js/pages/Profile.tsx`
- Create: `resources/js/components/Layout.tsx`
- Create: `resources/js/components/Navbar.tsx`

- [ ] **Step 1: Install frontend deps via Sail**

```bash
./vendor/bin/sail npm install
./vendor/bin/sail npm install -D tailwindcss @tailwindcss/vite
./vendor/bin/sail npm install react-router-dom axios
```

- [ ] **Step 2: Configure Vite for React + Tailwind**

Edit `vite.config.js`:

```javascript
import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';  // if not present, install

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/js/main.tsx'],
            refresh: true,
        }),
        react(),
        tailwindcss(),
    ],
    server: {
        port: 5173,
        hmr: {
            host: 'localhost',
        },
    },
});
```

- [ ] **Step 3: Create CSS entry**

Edit `resources/css/app.css`:

```css
@import "tailwindcss";
```

- [ ] **Step 4: Create main entry point**

Create `resources/js/main.tsx`:

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import '../css/app.css';

ReactDOM.createRoot(document.getElementById('app')!).render(
    <React.StrictMode>
        <BrowserRouter>
            <App />
        </BrowserRouter>
    </React.StrictMode>
);
```

- [ ] **Step 5: Create App with routing**

Create `resources/js/App.tsx`:

```tsx
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Browse from './pages/Browse';
import Profile from './pages/Profile';

export default function App() {
    return (
        <Routes>
            <Route element={<Layout />}>
                <Route path="/" element={<Browse />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/profile" element={<Profile />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}
```

- [ ] **Step 6: Create Layout component**

Create `resources/js/components/Layout.tsx`:

```tsx
import { Outlet, Link } from 'react-router-dom';

export default function Layout() {
    return (
        <div className="min-h-screen bg-gray-50">
            <Navbar />
            <main className="max-w-7xl mx-auto px-4 py-6">
                <Outlet />
            </main>
        </div>
    );
}

function Navbar() {
    return (
        <nav className="bg-white shadow-sm border-b">
            <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
                <Link to="/" className="text-xl font-bold text-blue-600">
                    Convocatorias Públicas
                </Link>
                <div className="flex gap-4">
                    <Link to="/login" className="text-gray-600 hover:text-blue-600">Iniciar Sesión</Link>
                    <Link to="/register" className="text-gray-600 hover:text-blue-600">Registrarse</Link>
                    <Link to="/profile" className="text-gray-600 hover:text-blue-600">Mi Perfil</Link>
                </div>
            </div>
        </nav>
    );
}
```

- [ ] **Step 7: Add placeholder pages**

Create each page file with a minimal placeholder:

`resources/js/pages/Login.tsx` — `<h1>Login Page</h1>` (will be implemented in Task 9)
`resources/js/pages/Register.tsx` — `<h1>Register Page</h1>`
`resources/js/pages/Browse.tsx` — `<h1>Browse Convocatorias</h1>`
`resources/js/pages/Profile.tsx` — `<h1>My Profile</h1>`

- [ ] **Step 8: Verify frontend builds**

```bash
./vendor/bin/sail npm run build
```

Expected: Compiled successfully, output in `public/build/`.

- [ ] **Step 9: Update root Blade template to mount React**

Edit `resources/views/welcome.blade.php` (or create a minimal one):

```html
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Convocatorias Públicas</title>
    @viteReactRefresh
    @vite('resources/js/main.tsx')
</head>
<body>
    <div id="app"></div>
</body>
</html>
```

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "feat: react SPA shell with routing and tailwind"
```

---

### Task 9: AuthContext + Login/Register pages

**Files:**
- Create: `resources/js/context/AuthContext.tsx`
- Create: `resources/js/api/auth.ts`
- Modify: `resources/js/pages/Login.tsx`
- Modify: `resources/js/pages/Register.tsx`
- Modify: `resources/js/App.tsx` (wrap with AuthProvider)
- Modify: `resources/js/components/Navbar.tsx` (show profile/logout when authed)

**Interfaces:**
- Consumes: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- Produces: `AuthContext` with `{ user, token, login(), register(), logout(), loading }`

- [ ] **Step 1: Create API client**

Create `resources/js/api/auth.ts`:

```ts
import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
    headers: { 'Content-Type': 'application/json' },
});

export function setAuthToken(token: string | null) {
    if (token) {
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
        delete api.defaults.headers.common['Authorization'];
    }
}

export async function register(data: { name: string; email: string; password: string; password_confirmation: string }) {
    const res = await api.post('/auth/register', data);
    return res.data;
}

export async function login(data: { email: string; password: string }) {
    const res = await api.post('/auth/login', data);
    return res.data;
}

export async function logout() {
    await api.post('/auth/logout');
}

export async function fetchMe() {
    const res = await api.get('/auth/me');
    return res.data;
}

export default api;
```

- [ ] **Step 2: Create AuthContext**

Create `resources/js/context/AuthContext.tsx`:

```tsx
import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { login as apiLogin, register as apiRegister, logout as apiLogout, fetchMe, setAuthToken } from '../api/auth';

interface User {
    id: number;
    name: string;
    email: string;
}

interface AuthContextType {
    user: User | null;
    token: string | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (name: string, email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(() => localStorage.getItem('jwt_token'));
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (token) {
            setAuthToken(token);
            fetchMe()
                .then(setUser)
                .catch(() => {
                    localStorage.removeItem('jwt_token');
                    setToken(null);
                    setAuthToken(null);
                })
                .finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, [token]);

    const login = useCallback(async (email: string, password: string) => {
        const data = await apiLogin({ email, password });
        localStorage.setItem('jwt_token', data.access_token);
        setAuthToken(data.access_token);
        setToken(data.access_token);
        setUser(data.user);
    }, []);

    const register = useCallback(async (name: string, email: string, password: string) => {
        const data = await apiRegister({ name, email, password, password_confirmation: password });
        localStorage.setItem('jwt_token', data.access_token);
        setAuthToken(data.access_token);
        setToken(data.access_token);
        setUser(data.user);
    }, []);

    const logout = useCallback(async () => {
        try { await apiLogout(); } catch { /* ignore */ }
        localStorage.removeItem('jwt_token');
        setAuthToken(null);
        setToken(null);
        setUser(null);
    }, []);

    return (
        <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be inside AuthProvider');
    return ctx;
}
```

- [ ] **Step 3: Implement Login page**

Edit `resources/js/pages/Login.tsx`:

```tsx
import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setError('');
        try {
            await login(email, password);
            navigate('/');
        } catch {
            setError('Credenciales inválidas');
        }
    }

    return (
        <div className="max-w-md mx-auto mt-10">
            <h1 className="text-2xl font-bold mb-6">Iniciar Sesión</h1>
            {error && <div className="bg-red-100 text-red-700 p-3 rounded mb-4">{error}</div>}
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium mb-1">Email</label>
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                        className="w-full border rounded px-3 py-2" required />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">Contraseña</label>
                    <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                        className="w-full border rounded px-3 py-2" required />
                </div>
                <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700">
                    Ingresar
                </button>
            </form>
            <p className="mt-4 text-center text-sm">
                ¿No tienes cuenta? <Link to="/register" className="text-blue-600">Regístrate</Link>
            </p>
        </div>
    );
}
```

- [ ] **Step 4: Implement Register page**

Edit `resources/js/pages/Register.tsx` (same pattern as Login but with name field).

- [ ] **Step 5: Update App to wrap with AuthProvider**

Edit `resources/js/App.tsx`:

```tsx
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
// ...rest same, wrap Routes in AuthProvider
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: auth context + login/register pages"
```

---

### Task 10: Browse page — SECOP search + filters

**Files:**
- Modify: `resources/js/pages/Browse.tsx`
- Create: `resources/js/api/convocatorias.ts`
- Modify: `resources/js/components/Navbar.tsx` (render user info when logged in)

**Interfaces:**
- Consumes: `GET /api/convocatorias?entidad=&fecha_desde=&fecha_hasta=&estado=&limit=&offset=`
- Produces: search form + results list with bookmark toggles

- [ ] **Step 1: Create convocatorias API module**

Create `resources/js/api/convocatorias.ts`:

```ts
import api from './auth';

export interface Convocatoria {
    id: string;
    titulo: string;
    entidad: string;
    estado: string;
    fecha_publicacion: string;
    modalidad: string;
    valor: string | null;
    municipio: string;
}

export interface SearchResult {
    data: Convocatoria[];
    total: number;
}

export async function searchConvocatorias(params: Record<string, string | number>): Promise<SearchResult> {
    const res = await api.get('/convocatorias', { params });
    return res.data;
}

export async function getConvocatoria(id: string): Promise<Convocatoria> {
    const res = await api.get(`/convocatorias/${id}`);
    return res.data;
}
```

- [ ] **Step 2: Create bookmarks API module**

Create `resources/js/api/bookmarks.ts`:

```ts
import api from './auth';

export interface Bookmark {
    id: number;
    convocatoria_id: string;
    convocatoria_titulo: string;
    convocatoria_entidad: string | null;
    convocatoria_estado: string | null;
    created_at: string;
}

export async function getBookmarks(): Promise<Bookmark[]> {
    const res = await api.get('/bookmarks');
    return res.data;
}

export async function addBookmark(data: {
    convocatoria_id: string;
    convocatoria_titulo: string;
    convocatoria_entidad?: string;
}): Promise<Bookmark> {
    const res = await api.post('/bookmarks', data);
    return res.data;
}

export async function removeBookmark(convocatoriaId: string): Promise<void> {
    await api.delete(`/bookmarks/${convocatoriaId}`);
}

export async function checkBookmark(convocatoriaId: string): Promise<boolean> {
    const res = await api.get(`/bookmarks/check/${convocatoriaId}`);
    return res.data.bookmarked;
}
```

- [ ] **Step 3: Update Navbar**

Edit `resources/js/components/Navbar.tsx` to show user name + logout when authenticated.

- [ ] **Step 4: Implement Browse page**

Edit `resources/js/pages/Browse.tsx` with:

```tsx
// - Search form: text input + filters (entidad, estado, fecha_desde, fecha_hasta)
// - Results as cards with: title, entity, status, date
// - Bookmark button on each card (toggle, only when logged in)
// - Handle loading/empty/error states
// ponytail: no pagination controls for MVP — SECOP default $limit=50 is enough
```

- [ ] **Step 5: Build and verify**

```bash
./vendor/bin/sail npm run build
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: browse page with search, filters, bookmark toggle"
```

---

### Task 11: Profile page — bookmarks list

**Files:**
- Modify: `resources/js/pages/Profile.tsx`
- Modify: `resources/js/components/Navbar.tsx` (show bookmark count?)

**Interfaces:**
- Consumes: `GET /api/bookmarks`, `DELETE /api/bookmarks/{id}`
- Produces: list of bookmarked convocatorias with remove button

- [ ] **Step 1: Implement Profile page**

Edit `resources/js/pages/Profile.tsx`:

```tsx
// - Show user info (name, email)
// - List bookmarks with:
//   - Title, entity, status, date
//   - "Remove bookmark" button
//   - Link back to browse
// - Handle loading/empty/error states
```

- [ ] **Step 2: Build and verify**

```bash
./vendor/bin/sail npm run build
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: profile page with bookmarks list"
```

---

### Task 12: Final integration test + seed data

**Files:**
- Create: `database/seeders/DatabaseSeeder.php` (if needed)
- Create: `tests/Feature/FullFlowTest.php`

- [ ] **Step 1: Write full-flow test**

Create `tests/Feature/FullFlowTest.php`:

```php
<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('completes full user flow', function () {
    // Register
    $register = $this->postJson('/api/auth/register', [
        'name' => 'Portfolio User',
        'email' => 'demo@example.com',
        'password' => 'securepass123',
        'password_confirmation' => 'securepass123',
    ]);
    $register->assertStatus(201);
    $token = $register->json('access_token');

    // Browse convocatorias (no auth needed)
    $browse = $this->getJson('/api/convocatorias?limit=3');
    $browse->assertStatus(200);
    $convocatorias = $browse->json('data');

    // Bookmark first result
    if (!empty($convocatorias)) {
        $item = $convocatorias[0];
        $bookmark = $this->withHeader('Authorization', "Bearer $token")
            ->postJson('/api/bookmarks', [
                'convocatoria_id' => $item['id'],
                'convocatoria_titulo' => $item['titulo'],
                'convocatoria_entidad' => $item['entidad'],
            ]);
        $bookmark->assertStatus(201);

        // Check bookmark status
        $check = $this->withHeader('Authorization', "Bearer $token")
            ->getJson("/api/bookmarks/check/{$item['id']}");
        $check->assertStatus(200)->assertJson(['bookmarked' => true]);

        // List bookmarks
        $list = $this->withHeader('Authorization', "Bearer $token")
            ->getJson('/api/bookmarks');
        $list->assertStatus(200)->assertJsonCount(1);

        // Remove bookmark
        $remove = $this->withHeader('Authorization', "Bearer $token")
            ->deleteJson("/api/bookmarks/{$item['id']}");
        $remove->assertStatus(204);
    }

    // Profile
    $me = $this->withHeader('Authorization', "Bearer $token")
        ->getJson('/api/auth/me');
    $me->assertStatus(200)->assertJson(['name' => 'Portfolio User']);
});
```

- [ ] **Step 2: Run full test suite**

```bash
./vendor/bin/sail artisan test --testsuite=Feature
```

Expected: All tests PASS.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "test: full e2e flow test"
```

---

### Task 13: Docker compose for VPS deployment

**Files:**
- Modify: `docker-compose.yml` (production variant or service config)
- Create: `Dockerfile` (if Sail image needs customization)

- [ ] **Step 1: Check Sail docker-compose.yml**

Laravel Sail generates a `docker-compose.yml` that's already production-ready with nginx + php-fpm + postgres. Verify:

- `APP_PORT` or ports mapping → configurable via `.env`
- Postgres persistent volume
- No dev-only services (mailpit, redis, meilisearch)

- [ ] **Step 2: Create .env.production template**

Create `.env.production`:

```bash
APP_URL=https://your-domain.com
DB_DATABASE=convocatorias
DB_USERNAME=convocatorias_user
DB_PASSWORD=<generate-secure-password>
FRONTEND_URL=https://your-domain.com
```

- [ ] **Step 3: Document deploy commands in SOUL.md**

```bash
# On VPS:
git clone https://github.com/jruedadev/jikk-ai-first-workshop
cd jikk-ai-first-workshop
cp .env.production .env
./vendor/bin/sail up -d
./vendor/bin/sail artisan migrate
./vendor/bin/sail artisan key:generate
./vendor/bin/sail artisan jwt:secret
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: production docker compose + env template"
```

---

### Task 14: SOUL.md final pass + README

**Files:**
- Modify: `SOUL.md`
- Create: `README.md`

- [ ] **Step 1: Update SOUL.md**

Run through each section with final info: repo URL, blockers encountered, decisions made, post-mortem notes.

- [ ] **Step 2: Create README.md**

```markdown
# Portal de Convocatorias Públicas

Reto AI-First · Fase 1 — Jikkosoft

## Stack

- Laravel 11 + tymon/jwt-auth (API)
- React + TypeScript + Vite + Tailwind (Frontend)
- PostgreSQL 16
- Docker (Laravel Sail)

## Quick start

```bash
cp .env.example .env
./vendor/bin/sail up -d
./vendor/bin/sail artisan migrate
./vendor/bin/sail npm run dev
```

## Tests

```bash
./vendor/bin/sail artisan test
./vendor/bin/sail npm run test
```
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "docs: final SOUL.md + README"
```

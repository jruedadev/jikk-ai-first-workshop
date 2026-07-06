# QA & Validation Guide

## Quick Start: E2E API Test

```bash
# Asume backend corriendo en :8000
./tests/e2e/bookmarks.sh
```

**Qué prueba:**
1. Signup + JWT token
2. Get profile (/auth/me)
3. Browse convocatorias (public)
4. Create bookmark
5. Check bookmark status
6. List bookmarks (profile)
7. Delete bookmark
8. Verify deleted
9. Logout

**Exit 0 = ✅ TODO OK**

---

## Frontend Manual Test

```bash
./tests/e2e/frontend-flow.sh
```

Guía de pasos manuales + API validation.  
Para CI/CD automatizado: `npm run test:e2e` (Playwright).

---

## Backend API Tests (Pest)

```bash
cd /path/to/jikk-ai-first-workshop

# Dentro de Sail
./vendor/bin/sail artisan test

# O directo si tienes PHP local
./vendor/bin/pest
```

**Cobertura:**
- AuthController (5 tests): register, login, me, logout
- BookmarkController (8 tests): list, store, check, destroy
- ConvocatoriaController (3 tests): index, show
- SecopService (3 tests): search, findById, mapping

**Total:** 21 tests

---

## Manual Verification Checklist

### Auth Flow
- [ ] POST /auth/register (new user)
- [ ] POST /auth/login (existing user)
- [ ] GET /auth/me (protected, requires token)
- [ ] POST /auth/logout
- [ ] Token stored in localStorage
- [ ] Unauthenticated requests → 401

### Bookmarks
- [ ] POST /bookmarks (create bookmark)
- [ ] GET /bookmarks (list user's bookmarks)
- [ ] GET /bookmarks/check/{convId} (is bookmarked?)
- [ ] DELETE /bookmarks/{convId} (remove bookmark)
- [ ] Bookmark persisted in PostgreSQL
- [ ] Only user's own bookmarks visible
- [ ] Cascading delete: user deleted → bookmarks deleted

### Convocatorias (SECOP)
- [ ] GET /convocatorias (public, no auth)
- [ ] GET /convocatorias?entidad=X&estado=Y (filters)
- [ ] GET /convocatorias?limit=20&offset=0 (pagination)
- [ ] GET /convocatorias/{id} (details)
- [ ] Data from datos.gov.co real-time

### Frontend Pages
- [ ] /register: form validation, signup flow
- [ ] /login: email/password, token storage
- [ ] /browse: convocatoria search, filters, pagination
- [ ] /profile: bookmark list, delete button
- [ ] Protected routes (redirect /login if no token)

---

## Database Queries

Conectar a PostgreSQL:
```bash
# Via Sail
./vendor/bin/sail db

# O psql direct
psql -h localhost -U jikk_user -d jikk_prod
```

**Check bookmarks:**
```sql
SELECT id, user_id, convocatoria_id, created_at 
FROM bookmarks 
ORDER BY created_at DESC;
```

**Check user:**
```sql
SELECT id, name, email, created_at 
FROM users 
WHERE email = 'test@example.com';
```

**Bookmarks per user:**
```sql
SELECT u.name, COUNT(b.id) as bookmarks 
FROM users u 
LEFT JOIN bookmarks b ON u.id = b.user_id 
GROUP BY u.id;
```

---

## Debugging

### 401 Unauthorized
- Token missing or expired
- Wrong Authorization header format: `Bearer <token>`
- `jwt.auth` middleware not applied to route

### Bookmark not visible in profile
- Check `/bookmarks` returns correct `user_id`
- Verify JWT token matches user
- Check `bookmarks.user_id` FK constraint

### SECOP API returns empty
- `datos.gov.co` might be down
- Try: `curl "https://www.datos.gov.co/resource/p6dx-8zbt.json?limit=1"`
- Check network in browser DevTools

### 404 on POST /bookmarks
- Verify middleware order (jwt.auth before route)
- Check route defined in `routes/api.php`
- Tail logs: `./vendor/bin/sail artisan tail`

---

## Perf Benchmarks

Once it's live, track:
```bash
# Response time for /browse (50 items)
time curl "http://localhost:8000/api/convocatorias?limit=50" > /dev/null

# DB query count (enable query log)
grep "SELECT" storage/logs/laravel.log | wc -l
```

Goal: < 200ms for /convocatorias, cached.

---

**See also:** manual_tests.md (edge cases, regressions)

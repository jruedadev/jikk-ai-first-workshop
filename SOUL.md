# SOUL.md — Portal de Convocatorias Públicas

**Proyecto:** Reto AI-First · Fase 1 (Jikkosoft, track DEV)
**Periodo:** 30 jun – 6 jul 2026 (6 días hábiles)
**Repo:** por definir
**Regla:** Cero código escrito a mano — todo generado vía Hermes Agent + LLM.

---

## 1. ¿Qué es y qué problema resuelve?

Portal web donde cualquier ciudadano consulta convocatorias públicas (SECOP Colombia) sin navegar APIs gubernamentales. Búsqueda, filtros por entidad/fecha/estado, bookmarks personales, perfil JWT.

---

## 2. Stack

| Capa | Tecnología | Por qué |
|------|-----------|---------|
| Backend | Laravel 11 API-only | Stack del autor. LLM lo genera bien. |
| Auth | tymon/jwt-auth | JWT stateless. |
| Frontend | React + TypeScript + Vite + Tailwind | Stack del autor. SPA standalone. |
| DB | PostgreSQL 16 | Docker, relaciones reales (users → bookmarks). |
| Tests | Pest PHP (back) + Vitest (front) | Nativos en cada ecosistema. |
| SECOP | Laravel Http facade | Cero deps nuevas. |
| Docker | Laravel Sail + compose | `php artisan sail:install` da Postgres lista. |
| Deploy | VPS Hostinger + `docker compose up` | Ya existe. |

---

## 3. Arquitectura

```
docker-compose.yml
├── api/      → Laravel 11 (nginx + php-fpm) :8080
├── client/   → React + Vite dev server :5173 → proxy API :8080
└── postgres  → :5432
```

En prod: Vite build → Laravel sirve `/client/dist/` como static. Solo Laravel + Postgres.

**Estructura (ponytail DDD — lo mínimo que funciona):**

```
app/
├── Http/Controllers/Api/   # Auth, Convocatoria, Bookmark
├── Http/Requests/           # Specs de entrada
├── Actions/                 # Use cases (solo cuando un controlador pesa)
├── Models/                  # Eloquent
├── Services/
│   └── SecopService.php     # Cliente datos.gov.co
└── Enums/                   # EstadoConvocatoria, etc.
database/
└── migrations/
resources/js/                # React + TS
routes/
├── api.php                  # JWT-protected routes
└── ...
tests/
├── Feature/                 # Pest tests
└── ...
```

`ponytail: Sin Repositories — Eloquent es el repository. Extraer cuando haya segunda fuente de datos. Sin ValueObjects — strings hasta que la validación se duplique. Sin Interfaces con una sola implementación.`

---

## 4. Cómo se usa Hermes + LLMs

**Flujo:**
1. Humano especifica en lenguaje natural.
2. Hermes descompone en tareas atómicas, escribe plan.
3. Hermes delega (o ejecuta): Claude Code para implementación Laravel/React.
4. Hermes revisa resultados, corre tests, retroalimenta.
5. Hermes actualiza SOUL.md con decisiones y bloqueos.

---

## 5. Decisiones y trade-offs

| Decisión | Descartado | Por qué |
|----------|-----------|---------|
| Laravel API + React SPA | FastAPI/HTMX | Stack del autor → revisiones rápidas, detecta alucinaciones. |
| tymon/jwt-auth | Sanctum cookies | Stateless, JWT explícito como pidió. |
| PostgreSQL | SQLite | Docker ya existe, datos relacionales. |
| Docker en VPS | Render/Vercel/Neon | VPS ya existe → $0 extra, sin hibernación. |
| DDD-light (Actions) | Hexagonal completo | Para 3 tablas, hexagonal es sobreingeniería. Se extrae si crece. |

---

## 6. Bloqueos y resoluciones

*(Se completa durante implementación.)*

---

## 7. Deuda consciente

- Sin CI/CD — `docker compose up` manual.
- Sin E2E — tests Feature cubren flujos críticos.
- Tailwind CDN en desarrollo — buildear si el CSS se vuelve complejo.

---

## 8. Enlace al repo

Pendiente — se define al crear el proyecto.

---
*Última actualización: 1 jul 2026, post stack decision.*
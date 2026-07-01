# SOUL.md — Portal de Convocatorias Públicas

## Proyecto y problema que resuelve

Portal web para buscar convocatorias públicas colombianas del SECOP I, guardar favoritos (bookmarks) y consultar el perfil personal. Construido sin escribir código a mano: toda la implementación fue generada por agentes IA (Hermes + Claude/DeepSeek) a partir de especificaciones, prompts e iteraciones.

El problema: acceder a datos de contratación pública en Colombia requiere navegar portales complejos o consultar APIs crudas. Este portal ofrece una interfaz limpia con búsqueda, filtros y persistencia de bookmarks.

## Stack y arquitectura

- **Backend:** Laravel 11 (PHP 8.3+), API-only, stateless
- **Auth:** tymon/jwt-auth (JWT stateless, sin Sanctum/cookies)
- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS 4
- **DB:** PostgreSQL 16 (Docker)
- **Tests:** Pest/PHPUnit (backend, 21 tests) + Playwright (E2E smoke)
- **Infra:** Docker Compose (Laravel Sail + pgsql)
- **Deploy target:** VPS Hostinger, `docker compose up`

### Arquitectura interna (DDD-light "Ponytail")

```
Request (validation) → Controller → Action/Service → Model
```

- Controllers reciben Requests que validan input
- Actions encapsulan casos de uso (RegisterAction, LoginAction)
- Services integran APIs externas (SecopService → datos.gov.co)
- Sin Repositories hasta que haya segunda fuente de datos
- Sin Interfaces con una sola implementación

## Cómo se usó Hermes/LLMs

### Modelos utilizados
- **Hermes Agent** (Nous Research) como orquestador principal — coordina tareas, ejecuta comandos, lee/escribe archivos
- **DeepSeek v4 Pro** (vía OpenRouter) como LLM de implementación — genera código Laravel/PHP y React/TypeScript
- **Claude Sonnet 4** como subagente vía `delegate_task` — tareas paralelas de scaffolding y debugging

### Flujo de trabajo

1. **Especificación inicial** — Se definió el alcance en `CLAUDE.md` con requisitos mínimos, stack y convenciones
2. **Tareas atómicas** — Cada feature se descompuso en tareas con `todo`: Task 1 (scaffold), Task 2 (auth tests), Task 3 (auth impl), etc.
3. **Subagentes paralelos** — Tareas independientes se delegaron a subagentes Claude (`delegate_task`) para acelerar
4. **Iteración correctiva** — Cada fallo de test o build se depuró iterativamente: leer error → entender causa raíz → parchear → re-ejecutar
5. **Verificación continua** — Tests de backend (21/21), build de frontend, y finalmente E2E smoke test

### Prompts clave

- **Auth scaffold:** "Create Laravel 11 API-only project with tymon/jwt-auth, Pest PHP for testing, DDD-light structure"
- **SECOP integration:** "Build SecopService that queries datos.gov.co/resource/p6dx-8zbt.json with filters: entidad, fecha_desde, fecha_hasta, estado"
- **Frontend shell:** "React SPA with Vite + Tailwind + react-router-dom, auth context with JWT, proxy /api to Laravel"
- **E2E test:** "Playwright smoke test: register → login → browse → toggle bookmark → verify in profile → remove"

## Decisiones y trade-offs

| Decisión | Por qué | Trade-off |
|----------|---------|-----------|
| JWT stateless (tymon/jwt-auth) | Sin sesiones, escalable, alineado con API-only | Más boilerplate que Sanctum; manejo manual de refresh |
| DDD-light sin Repositories | Una sola fuente de datos (PostgreSQL), YAGNI | Si se agrega MySQL/cache, toca refactor |
| SECOP sin caché | Datos en vivo siempre frescos | Llamada a API externa en cada búsqueda (lento) |
| `$where` descartado, params directos | API SODA de datos.gov.co no soporta `$where` | Sin búsqueda parcial (LIKE), solo exact match en entidad |
| Sin filtros de fecha en MVP | API SODA no expone parámetros directos para fecha | Búsqueda limitada a entidad + estado |
| Vite en host, no en container | Evita complejidad de Node dentro de Sail | Build manual antes de deploy |
| Playwright en host | Más rápido que dentro del container | Requiere Chromium instalado localmente |

## Bloqueos y cómo se resolvieron

### 1. Permisos de archivos (UID 1337 vs 1000)
El container Sail escribe archivos como UID 1337 (`sail`). El host es UID 1000 (`jruedadev`). Esto causó `Permission denied` al leer/escribir `app/` desde el host.
**Solución:** Workflow con `docker compose cp` para extraer → editar en host → copiar de vuelta. Los permisos se fijan con `chmod 644` antes del copy.

### 2. SECOP API rechaza `$where`
El `SecopService` original usaba SoQL `$where` para filtrar. La API respondía "Unrecognized arguments [$where]".
**Solución:** Reemplazar `$where` por parámetros directos de campo (`entidad`, `estado_del_procedimiento`). El mapeo de campos (`mapItem`) se ajustó a los nombres reales del dataset.

### 3. Mismatch de campos API ↔ Frontend
Browse.tsx esperaba `id_convocatoria`, `nombre_entidad`, `objeto_contrato` pero la API devolvía `id`, `entidad`, `titulo`. Además, la respuesta viene envuelta en `{ data: [...], total: N }` y el frontend no extraía `resp.data`.
**Solución:** Alinear el tipo `Convocatoria` y las referencias en JSX con los nombres reales del backend. Extraer `resp.data`.

### 4. Puerto 5173 ocupado por Docker
El `docker-compose.yml` de Sail mapea el puerto 5173, colisionando con Vite.
**Solución:** Cambiar Vite a puerto 5174 y actualizar `playwright.config.ts`.

### 5. `auth:api` no lanza 401 con tymon/jwt-auth
El middleware `auth:api` con tymon/jwt-auth no rechaza requests sin token como 401. `jwt.auth` sí lo hace.
**Solución:** Usar `middleware('jwt.auth')` en todas las rutas protegidas.

## Qué se mejoraría

1. **Caché de SECOP** — Redis con TTL de 5 min para búsquedas frecuentes; la API externa es el cuello de botella
2. **Búsqueda parcial (LIKE)** — Implementar `$q` (full-text search) si el dataset lo soporta, o fallback client-side con filtrado en memoria
3. **Paginación real** — La API SECOP soporta `$limit`/`$offset`; el frontend solo muestra `total` sin controles de página
4. **Filtros de fecha** — Investigar si `fecha_de_publicacion_del` funciona como parámetro directo en SODA
5. **Dockerización de producción** — `docker-compose.prod.yml` con Nginx, SSL, variables de entorno segregadas
6. **Test coverage** — Agregar tests para edge cases de auth (token expirado, refresh) y más escenarios E2E
7. **UI/UX** — Estados de carga, mensajes de error, feedback visual en toggle de bookmarks
8. **CI/CD** — GitHub Actions para correr tests en cada PR

## Repositorio

https://github.com/jruedadev/jikk-ai-first-workshop

---

*Generado con Hermes Agent + DeepSeek v4 Pro, julio 2026. Reto AI-First Fase 1, Jikkosoft.*

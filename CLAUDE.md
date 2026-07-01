# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Contexto del reto

Este repositorio corresponde al **Reto AI-First · Fase 1** de Jikkosoft (track DEV): construir el
**Portal de Convocatorias Públicas**, una app con autenticación, backend, base de datos e integración
con datos.gov.co (SECOP), en 6 días hábiles (30 jun – 6 jul 2026), sin escribir código a mano.

Regla central del reto: todo el código debe generarse a través de **Hermes** como agente principal
más un LLM (Claude, Codex, etc.) para implementar. El trabajo humano es especificar, orquestar y
revisar — no escribir código línea por línea.

### Requisitos mínimos del producto

| Componente | Requisito |
|---|---|
| Autenticación | Registro e inicio de sesión con JWT — perfil propio |
| Backend | API REST — búsqueda, filtros, gestión de bookmarks |
| Frontend | Browse de convocatorias, guardar favoritos, perfil |
| Base de datos | PostgreSQL o SQLite — tablas: usuarios, bookmarks, búsquedas guardadas |
| Integración | datos.gov.co SECOP (API SODA), consulta en vivo por entidad/fecha/estado |

Endpoint de referencia (SECOP I, sin API key): `https://www.datos.gov.co/resource/p6dx-8zbt.json`

### Entregables

1. Repositorio público (GitHub/GitLab) con el proyecto funcional.
2. **SOUL.md** — tan importante como el código. Debe incluir: proyecto y problema que resuelve,
   stack/arquitectura, cómo se usó Hermes/LLMs (specs/prompts clave, iteraciones), decisiones y
   trade-offs, bloqueos y cómo se resolvieron, qué se mejoraría, enlace al repo.
3. Demo corta (5–7 min) en la fecha de evaluación.

### Criterios de evaluación

Calidad y trazabilidad del SOUL.md, autonomía resolviendo bloqueos, calidad de la orquestación de IA
(claridad de specs, iteración, contexto), funcionamiento end-to-end (auth + browse SECOP + bookmarks
persistidos en DB), previsión y comunicación a tiempo (créditos de LLM, bloqueos).

## Estado del proyecto

Este repositorio está vacío / en fase inicial. Falta definir stack, arquitectura y estructura de
carpetas para el Portal de Convocatorias descrito arriba.

## Stack definido

- **Backend:** Laravel 11 (PHP 8.3+), API-only
- **Auth:** tymon/jwt-auth (JWT stateless)
- **Frontend:** React + TypeScript + Vite + Tailwind CSS
- **DB:** PostgreSQL 16 (via Docker)
- **Tests:** Pest PHP (back) + Vitest (front)
- **Docker:** Laravel Sail + custom docker-compose (nginx + php-fpm + postgres)
- **Deploy:** VPS Hostinger, `docker compose up`

## Comandos de desarrollo

| Comando | Descripción |
|---------|-------------|
| `./vendor/bin/sail up -d` | Levantar servicios Docker |
| `./vendor/bin/sail artisan migrate` | Migrar DB |
| `./vendor/bin/sail artisan test` | Tests backend (Pest) |
| `./vendor/bin/sail artisan test --filter=test_name` | Test único |
| `./vendor/bin/sail npm run dev` | Frontend dev |
| `./vendor/bin/sail npm run test` | Tests frontend (Vitest) |
| `./vendor/bin/sail npm run build` | Build frontend prod |

## Estructura y convenciones

- DDD-light: Controllers → Requests (Specs) → Actions (Use Cases) → Models
- `ponytail:` comentarios marcan simplificaciones deliberadas
- Sin Repositories hasta que haya segunda fuente de datos
- Sin Interfaces con una sola implementación

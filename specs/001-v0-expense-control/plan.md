# Implementation Plan: Pega Rentable v0

**Branch**: `001-v0-expense-control` | **Date**: 2025-10-31 | **Spec**: [spec.md](./spec.md)

## Summary

A two-tier web application: a Go HTTP API over an embedded SQLite database, and a React
single-page application served separately in development. Expenses, remuneraciones and
budget lines are captured against projects; the financial summary (EERR) is computed on
demand from those records rather than stored, so it can never drift from the underlying data.

The database is seeded on first run from `docs/source-data/excel-baseline.json`, the dataset
extracted from the client's real workbook, which makes reconciliation an executable test
rather than a promise.

## Technical Context

**Language/Version**: Go 1.26 (backend), TypeScript 5.7 / React 19 (frontend)
**Primary Dependencies**: Echo v4, GORM, `glebarez/sqlite` (pure-Go, no CGO); Vite 7,
TailwindCSS 4, TanStack Query 5, React Router 7
**Storage**: SQLite file at `backend/data/pega-rentable.db`; attachments on local disk at
`backend/data/uploads/`
**Testing**: Go standard `testing` package for the financial reconciliation suite
**Target Platform**: Modern browsers, mobile-first (360px and up)
**Project Type**: Web application (frontend + backend)
**Performance Goals**: Prototype scale — ~10 active projects, a few thousand expense records
**Constraints**: Must run from a clean clone with no cloud services; amounts must preserve
decimal precision; UI in Chilean Spanish, code in English

## Stack Rationale

**Why Go for the backend.** It compiles to a single dependency-free binary, starts instantly,
and has an excellent concurrency and HTTP story — the same code that runs the prototype can
serve a real multi-tenant SaaS without a rewrite. It is also one of the most in-demand backend
languages today and was explicitly within the user's allowed set.

**Why Echo.** A thin, fast router with first-class middleware (CORS, logging, recovery, static
file serving) and no framework ceremony. It does not hide HTTP, so the API stays obvious.

**Why GORM + pure-Go SQLite.** `glebarez/sqlite` avoids CGO entirely, which means the project
builds and runs anywhere with just `go run` — no toolchain surprises for a prototype meant to
be demoed. GORM's dialect abstraction makes the eventual PostgreSQL migration a driver swap
plus a connection string.

**Why React + Vite + Tailwind.** React 19 with TypeScript is the most widely used and hired-for
frontend stack; Vite gives sub-second hot reload for fast iteration; Tailwind makes
mobile-first responsive layout a matter of class names rather than a separate CSS discipline.
TanStack Query removes hand-rolled loading/caching/invalidation code, which matters because
every write must immediately refresh the financial summary (FR-003 / SC-003).

## Constitution Check

| Principle | How the design satisfies it |
|---|---|
| I. Faithful to the spreadsheet | Seed data comes from the workbook; a Go test asserts the computed EERR equals the workbook totals to the cent |
| II. Capture speed | A persistent floating action button routes to the expense form from any screen; only five fields are required |
| III. Three document realities | `expenses` and `remunerations` are separate tables with separate endpoints and separate forms; `document_type` has no "remuneración" value |
| IV. Every peso has a payer | `payer_entity_id` is non-nullable on both expense and remuneration; the summary always returns the payer breakdown |
| V. Documentary backup | A polymorphic `attachments` table keyed by owner type and id; upload is a separate call after creation |
| VI. v0 says so | No auth; a visible "Prototipo v0" badge in the UI; every autonomous decision recorded in `docs/ASSUMPTIONS.md` |

No violations. No complexity deviations to justify.

## Project Structure

```
pega-rentable/
├── backend/
│   ├── cmd/server/main.go           # Entry point: config, DB, migrate, seed, routes
│   ├── internal/
│   │   ├── config/                  # Environment configuration
│   │   ├── database/                # Connection, auto-migration
│   │   ├── models/                  # GORM entities
│   │   ├── handlers/                # HTTP handlers per resource
│   │   ├── services/                # Financial summary computation
│   │   ├── seed/                    # Baseline import from excel-baseline.json
│   │   └── money/                   # Decimal money type and VAT rules
│   ├── data/                        # SQLite file + uploads (gitignored)
│   └── go.mod
├── frontend/
│   ├── src/
│   │   ├── api/                     # Typed HTTP client
│   │   ├── components/              # Reusable UI
│   │   ├── features/                # projects, expenses, remunerations, summary, budget
│   │   ├── hooks/                   # TanStack Query hooks
│   │   ├── lib/                     # Formatting, constants
│   │   └── types/                   # Shared API types
│   ├── index.html
│   └── package.json
├── docs/
│   ├── ASSUMPTIONS.md
│   └── source-data/excel-baseline.json
└── specs/001-v0-expense-control/
```

## Data Model

See [data-model.md](./data-model.md).

## API Contracts

See [contracts/api.md](./contracts/api.md).

## Design Decisions

**The financial summary is computed, never stored.** Every request to
`GET /api/projects/:id/summary` aggregates expenses and remuneraciones live. At prototype
scale this is trivially fast, and it makes it structurally impossible for the summary to
disagree with the ledger — which was the client's original complaint about the spreadsheet.

**Money is stored as `float64` with explicit rounding only at display time.** The workbook
carries values such as `2093599.29` and `359692.64`; storing integers in pesos would discard
them and break reconciliation. A dedicated `money` package centralizes VAT derivation and
rounding so the rule lives in exactly one place.

**Attachments are polymorphic.** One `attachments` table with `owner_type` + `owner_id`
covers both expenses and remuneraciones without duplicating upload logic. Files are written
to disk with a generated name; the original filename is preserved as metadata.

**Seeding is idempotent.** The seeder checks for an existing company before importing, so
restarting the server never duplicates the baseline.

**CORS is wide open in development.** The frontend runs on port 5173 and the API on 8080;
this is a prototype-only convenience and is noted as such in the code.

## Phase Sequence

1. Backend foundation — module, config, database, models, migrations.
2. Money and summary services, with the reconciliation test.
3. Seeder importing the baseline workbook data.
4. HTTP handlers and routing for every resource.
5. Frontend foundation — Vite, Tailwind theme on `#00817f`, routing, API client.
6. Feature screens — project list, expense capture, remuneraciones, summary, budget.
7. Verification: build both tiers, run the reconciliation test, exercise the API, confirm the
   seeded figures match the workbook.
8. README with run instructions, stack rationale and the assumptions index.

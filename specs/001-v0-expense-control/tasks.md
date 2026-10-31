# Tasks: Pega Rentable v0

**Feature**: `001-v0-expense-control` | **Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

Tasks are grouped by the phase sequence in the plan. `[P]` marks work that touches disjoint
files and can proceed in parallel.

## Phase 1 — Backend foundation

- [ ] T001 Initialize the Go module and add Echo, GORM and the pure-Go SQLite driver
- [ ] T002 `internal/config`: port, database path, upload directory, CORS origins
- [ ] T003 `internal/money`: decimal rounding helpers, 19% VAT derivation, document-type rules
- [ ] T004 `internal/models`: Company, PayerEntity, CostCategory, Project, Expense,
      Remuneration, Attachment, BudgetLine, per data-model.md
- [ ] T005 `internal/database`: connection, auto-migration, many-to-many join table

## Phase 2 — Financial logic

- [ ] T006 `internal/services/summary.go`: compute the project summary (income, spend, margin,
      per category, per payer, per document type, paid vs pending, budget total)
- [ ] T007 Reconciliation test asserting the seeded baseline reproduces the workbook totals

## Phase 3 — Seeding

- [ ] T008 `internal/seed`: idempotent import of `docs/source-data/excel-baseline.json`,
      applying the REM-to-Remuneración rule (A-007) and parsing worker names from the detail

## Phase 4 — HTTP layer

- [ ] T009 [P] `handlers/catalog.go`: cost categories, payer entities
- [ ] T010 [P] `handlers/project.go`: list, create, read, update, close, summary
- [ ] T011 [P] `handlers/expense.go`: list with filters, create, update, delete
- [ ] T012 [P] `handlers/remuneration.go`: list with filters, create, update, delete
- [ ] T013 [P] `handlers/attachment.go`: upload, serve, delete
- [ ] T014 [P] `handlers/budget.go`: list, create, update, delete
- [ ] T015 `cmd/server/main.go`: wire config, database, migration, seed, middleware, routes

## Phase 5 — Frontend foundation

- [ ] T016 Scaffold Vite + React 19 + TypeScript; install Tailwind, TanStack Query,
      React Router
- [ ] T017 Tailwind theme built on `#00817f`; base typography and layout tokens
- [ ] T018 `src/types`: API types mirroring the contracts
- [ ] T019 `src/api`: typed fetch client with error normalization
- [ ] T020 `src/lib`: CLP formatting, date formatting, Spanish labels and enums
- [ ] T021 App shell: responsive navigation, project switcher, persistent "new expense" action,
      v0 prototype badge

## Phase 6 — Frontend features

- [ ] T022 [P] Projects: list with per-project margin, create form, close action
- [ ] T023 [P] Expense capture: mobile-first form with live VAT derivation and override
- [ ] T024 [P] Expense list: filters by category, payer, document type and status
- [ ] T025 [P] Remuneraciones: dedicated form and list, visually distinct from expenses
- [ ] T026 [P] Financial summary screen: headline figures and the three breakdowns
- [ ] T027 [P] Budget screen: planned lines and variance against actual
- [ ] T028 Attachment upload and preview on expense and remuneración detail

## Phase 7 — Verification

- [ ] T029 Build the backend, run the reconciliation test, exercise every endpoint
- [ ] T030 Build the frontend, run both tiers together, confirm the seeded figures render
- [ ] T031 Check responsiveness at 360px and desktop widths

## Phase 8 — Documentation

- [ ] T032 README: run instructions, stack rationale, assumptions index, project structure

## Dependencies

- Phase 1 blocks everything else.
- T006 depends on T004; T007 depends on T006 and T008.
- Phase 4 depends on Phases 1–3; T015 depends on T009–T014.
- Phase 5 depends on the contracts, not on the backend being finished.
- Phase 6 depends on T016–T021.
- Phase 7 depends on Phases 4 and 6.

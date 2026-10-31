# Feature Specification: Pega Rentable v0 — Project Cost Control & Automatic EERR

**Feature Branch**: `001-v0-expense-control`
**Created**: 2025-10-31
**Status**: Draft
**Input**: `Requerimientos de Alto Nivel v0.1.pdf` (HLR §4–§5, §8) and the client's live
workbook `000 CONTROL PROTECCIONES METALICAS MUNI SERENA.xlsx`

---

## Overview

Small Chilean construction companies run every signed contract ("obra") as its own tiny P&L,
tracked in a separate Excel workbook. The founding client maintains one workbook per contract
with five sheets, re-typing the same numbers into a hand-built income statement (`EERR`) to
find out whether a job is making money.

Pega Rentable v0 replaces that workbook with a responsive web application: expenses are
captured once, in seconds, from the phone on site; the income statement, the per-category
breakdown and the per-payer breakdown are generated continuously and automatically.

v0 is a **validation prototype for one company**. It deliberately omits projected costs,
automated partner settlement, multi-tenant onboarding and role-based permissions — all of
which are already committed to v1 (HLR §6) or parked in the backlog (HLR §7).

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Log an expense in seconds from the site (Priority: P1)

As the site administrator standing at the counter in Sodimac with a freshly printed factura,
I want to record the purchase against the right obra in a few taps and photograph the
document, so that the expense is captured while I remember it and the paper can be lost
without consequence.

**Why this priority**: This is the core of the client's stated pain — "nosotros todos los días
tenemos gastos". If capture is not faster than the spreadsheet, nothing else in the product
matters. Everything else in v0 is derived from the data this story produces.

**Independent Test**: With a project already in the system, open the app on a phone-sized
viewport, create an expense with supplier, document type, category, payer entity and net
amount, attach an image, and confirm the expense appears in the project's expense list with
VAT correctly derived and the attachment retrievable.

**Acceptance Scenarios**:

1. **Given** an active project, **When** the user records a Factura for $100.000 net,
   **Then** the system derives $19.000 VAT and a $119.000 total, and stores the expense
   against that project.
2. **Given** an active project, **When** the user records a Boleta for $7.000,
   **Then** VAT is $0 and the total is $7.000.
3. **Given** an expense form, **When** the user leaves RUT, folio, payment method and notes
   empty, **Then** the expense is still accepted.
4. **Given** a recorded expense, **When** the user attaches a photo of the document,
   **Then** the attachment is listed on the expense and can be opened afterwards.
5. **Given** a Factura whose printed VAT differs from the derived 19%, **When** the user
   overrides the VAT amount, **Then** the system stores the overridden value and recomputes
   the total.

---

### User Story 2 - See whether the obra is making money, right now (Priority: P1)

As the owner/partner, I want a live income statement per contract — recognized income, gross
spend, gross margin, spend by cost category and spend by payer entity — so that I can tell
whether a job is profitable without rebuilding the `EERR` sheet by hand.

**Why this priority**: This is the client's explicit second request ("que el sistema me vaya
generando esta planilla") and the reason the data in Story 1 is worth capturing. Delivered
together with Story 1, it already replaces the workbook.

**Independent Test**: With the baseline project seeded from the client's real workbook, open
the project summary and verify every figure matches the workbook to the peso.

**Acceptance Scenarios**:

1. **Given** the seeded baseline project, **When** the user opens the financial summary,
   **Then** gross spend reads 4.898.934,77 and gross margin reads 6.620.544,75.
2. **Given** the seeded baseline project, **When** the user reads the category breakdown,
   **Then** it shows Remuneraciones 2.267.500, Materiales 2.093.599,29, Gastos Generales
   518.551,53, Equipos 19.283,95, and Viáticos and Subcontrato at 0.
3. **Given** the seeded baseline project, **When** the user reads the payer breakdown,
   **Then** it shows MAURO 2.018.876,04, CESAR 2.254.469,98 and EDP 625.588,75.
4. **Given** a new expense is recorded, **When** the user returns to the summary,
   **Then** the totals already include it, with no manual recalculation step.
5. **Given** the seeded baseline project, **When** the user reads the document-type split,
   **Then** facturas show net 1.893.119,13 / VAT 359.692,64 and boletas show net 2.646.123
   with no VAT.

---

### User Story 3 - Pay a worker without pretending it is a receipt (Priority: P2)

As the owner, when I transfer money to one of the workers ("los viejos"), I want to record it
as a Remuneración against a named person with the transfer screenshot attached, so that it is
never confused with an invoiced purchase and still lands in the project's cost total.

**Why this priority**: The client raised this explicitly as a distinct case the spreadsheet
handles badly. It is P2 rather than P1 only because the money can technically be captured as a
generic expense first; the dedicated flow is what makes the record honest.

**Independent Test**: Record a payment to a named worker, confirm it does not appear under
Factura or Boleta anywhere in the UI, and confirm it increases the Remuneraciones line of the
financial summary.

**Acceptance Scenarios**:

1. **Given** an active project, **When** the user records a Remuneración of $250.000 to
   "FRANKLIN" paid by CESAR, **Then** no document type is requested and no VAT is computed.
2. **Given** a recorded Remuneración, **When** the user opens the financial summary,
   **Then** its amount is included in gross spend and attributed to the Remuneraciones
   category and to CESAR.
3. **Given** a recorded Remuneración, **When** the user filters the expense list by document
   type, **Then** the Remuneración is never returned as a Factura or a Boleta.
4. **Given** a Remuneración, **When** the user attaches the transfer receipt,
   **Then** it is stored and retrievable like any other backup document.

---

### User Story 4 - Run several obras side by side (Priority: P2)

As the owner running five or six contracts at once, I want each obra to be its own cost
centre with its own figures, and to switch between them quickly, so that one workbook per
contract becomes one screen per contract.

**Why this priority**: Multi-project is what makes the tool better than the spreadsheet rather
than merely equivalent, but a single project already validates Stories 1–3.

**Independent Test**: Create a second project, record expenses in both, and confirm each
project's summary reflects only its own expenses.

**Acceptance Scenarios**:

1. **Given** two active projects, **When** the user records an expense in one,
   **Then** the other project's totals are unchanged.
2. **Given** several projects, **When** the user opens the project list,
   **Then** each project shows its contract value, spend to date and current margin.
3. **Given** a finished obra, **When** the user closes the project,
   **Then** it stops appearing among active projects but its figures remain readable.

---

### User Story 5 - Compare planned labour cost against reality (Priority: P3)

As the owner, I want the lightweight budget I already sketch in `Presup` (day rates for
soldador, ayudante, equipment) shown next to actual spend, so that I can see at a glance
whether the job is drifting.

**Why this priority**: Useful context, but the client's priority was explicitly data entry
first. The product is already valuable without it.

**Independent Test**: With budget lines seeded for the baseline project, open the budget view
and confirm planned total and actual spend are shown side by side with the variance.

**Acceptance Scenarios**:

1. **Given** seeded budget lines, **When** the user opens the budget view,
   **Then** the planned total reads 1.112.000.
2. **Given** budget lines and recorded expenses, **When** the user opens the budget view,
   **Then** planned versus actual spend and the resulting variance are displayed.

---

### Edge Cases

- A Factura whose printed VAT is not exactly 19% of net (rounding in the supplier's system):
  the user must be able to override VAT; the stored total always equals net + VAT.
- An expense recorded as "por pagar" rather than "pagado": it must count toward committed
  spend and be visibly distinguishable from settled spend.
- An expense entered against a payer entity that is later renamed: existing expenses keep
  pointing at the same entity.
- Fractional pesos: the workbook carries amounts such as 2.093.599,29; the system must not
  round them away, or reconciliation fails.
- The same project being viewed on a 360px phone and a 1440px desktop: both must be usable.
- Deleting a project that already has expenses: must not silently destroy the financial
  history (v0 closes projects rather than deleting them when expenses exist).
- An attachment that is neither an image nor a PDF: must be rejected with a clear message.

---

## Requirements *(mandatory)*

### Functional Requirements

**Projects**

- **FR-001**: The system MUST let a user create a project representing one contract/obra,
  with name, short code (cost centre), client name, contract net amount, start date and
  status.
- **FR-002**: The system MUST derive the contract VAT and gross contract value from the
  contract net amount, allowing explicit override.
- **FR-003**: The system MUST let a user record a factoring discount against a project's
  income, because the client's workbook applies one ("c/dscto Factoring").
- **FR-004**: The system MUST present a list of projects showing, per project, contract
  value, spend to date and current gross margin.
- **FR-005**: The system MUST support switching the active project from anywhere in the
  application.
- **FR-006**: The system MUST support closing a project without erasing its records.

**Expense capture**

- **FR-007**: The system MUST let a user record an expense with: date, supplier, document
  type (Factura or Boleta), cost category, payer entity, net amount, VAT amount, total,
  settlement status, and optionally RUT, folio, payment method and free-text notes.
- **FR-008**: The system MUST derive VAT at 19% of the net amount for Facturas and 0 for
  Boletas, and MUST allow the user to override the derived VAT.
- **FR-009**: The system MUST require only date, category, payer entity, net amount and
  document type; all other expense fields MUST be optional.
- **FR-010**: The system MUST associate every expense with exactly one project.
- **FR-011**: The system MUST let a user edit and delete a previously recorded expense.
- **FR-012**: The system MUST let a user list and filter a project's expenses by category,
  payer entity, document type and settlement status.

**Remuneraciones**

- **FR-013**: The system MUST provide a record type for informal worker payments that
  captures date, worker name, payer entity, amount, detail and settlement status, and that
  carries no document type and no VAT.
- **FR-014**: The system MUST include remuneraciones in the project's gross spend and in the
  Remuneraciones cost category.
- **FR-015**: The system MUST never classify or expose a remuneración as a Factura or Boleta.
- **FR-016**: The system MUST let a user edit and delete a remuneración.

**Attachments**

- **FR-017**: The system MUST let a user attach one or more images or PDFs to any expense or
  remuneración, after the record has been created.
- **FR-018**: The system MUST store attachments durably and make them retrievable for as long
  as the parent record exists.
- **FR-019**: The system MUST reject attachments that are neither images nor PDFs, and MUST
  reject files above a documented size limit.
- **FR-020**: The system MUST NOT require an attachment in order to save a record.

**Financial summary (EERR)**

- **FR-021**: The system MUST generate, per project and without a manual recalculation step:
  recognized income, gross spend, gross margin, and margin per partner.
- **FR-022**: The system MUST break gross spend down by cost category.
- **FR-023**: The system MUST break gross spend down by payer entity.
- **FR-024**: The system MUST break spend down by document type, showing net, VAT and total
  separately for Facturas, Boletas and Remuneraciones.
- **FR-025**: The system MUST distinguish settled spend ("pagado") from committed but unpaid
  spend ("por pagar").
- **FR-026**: The computed figures MUST reconcile exactly with the client's workbook for the
  seeded baseline project.

**Payer entities and categories**

- **FR-027**: The system MUST maintain a list of payer entities that can fund expenses, and
  MUST allow new ones to be added.
- **FR-028**: The system MUST associate payer entities with the company in a way that permits
  the same entity to be linked to more than one company later, without reshaping the data.
- **FR-029**: The system MUST provide the cost categories already in use (Remuneraciones,
  Materiales, Equipos, Subcontrato, Gastos Generales, Viáticos), each with its short code.

**Budget**

- **FR-030**: The system MUST let a user record budget lines per project with concept, unit
  cost, unit, planned quantity and planned total.
- **FR-031**: The system MUST display planned budget against actual spend with the variance.

**Seeding and data fidelity**

- **FR-032**: The system MUST seed, on first run, the baseline company, project, payer
  entities, cost categories, 51 historical expense records and 7 budget lines extracted from
  the client's workbook.
- **FR-033**: The system MUST preserve fractional peso amounts without rounding them in
  storage or in aggregate computation.

**Interface**

- **FR-034**: The interface MUST be in Chilean Spanish and MUST format money as Chilean pesos.
- **FR-035**: The interface MUST be fully usable from a 360px-wide phone viewport through to a
  desktop viewport.
- **FR-036**: Recording an expense MUST be reachable in one action from any screen.

### Key Entities

- **Company** — the construction business; owns projects. One in v0; the model admits many.
- **Project** — one contract/obra and cost centre: name, code, client, contract amounts,
  factoring discount, partner count, start date, status.
- **PayerEntity** — a partner or related entity that funds expenses (MAURO, CESAR, EDP),
  linked to companies many-to-many.
- **CostCategory** — the taxonomy tagging spend (REM, MAT, EQUI, S/C, GG, VIATICOS).
- **Expense** — an invoiced or receipted purchase against a project, attributed to a payer
  entity, carrying net/VAT/total and settlement status.
- **Remuneration** — an informal worker payment against a project, attributed to a payer
  entity and to a named worker, with no tax document and no VAT.
- **Attachment** — an image or PDF backing an expense or a remuneration.
- **BudgetLine** — a planned cost per concept for a project.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can record a complete expense, from opening the app to a saved record,
  in under 30 seconds on a phone.
- **SC-002**: The financial summary of the seeded baseline project reproduces the client's
  workbook exactly: gross spend 4.898.934,77; gross margin 6.620.544,75; margin per partner
  3.310.272,38; categories REM 2.267.500 / MAT 2.093.599,29 / GG 518.551,53 / EQUI 19.283,95;
  payers MAURO 2.018.876,04 / CESAR 2.254.469,98 / EDP 625.588,75.
- **SC-003**: The financial summary reflects a newly recorded expense without any explicit
  recalculation action by the user.
- **SC-004**: No remuneración appears anywhere in the product labelled as Factura or Boleta.
- **SC-005**: Every screen is operable at 360px width with no horizontal scrolling.
- **SC-006**: A developer can bring the whole prototype up from a clean clone following the
  README, with no cloud account or external service.
- **SC-007**: Every open HLR question answered autonomously is traceable to an entry in
  `docs/ASSUMPTIONS.md`.

---

## Out of Scope for v0

Carried from HLR §4 (No-Objetivos), §6 (committed to v1) and §7 (backlog):

- Projected/future costs and projected profitability (v1).
- Income milestones such as Anticipo/EDP1/EDP2 as managed records (v1); v0 models income as
  the contract value less the factoring discount.
- Automated partner settlement / `CUADRATURA` (backlog).
- OCR or automatic field extraction from photographed documents (backlog).
- Multi-tenant onboarding, authentication, roles and permissions (v1).
- Per-company configurable cost categories (v1).
- The `MT` sheet and whatever process it represents (explicitly excluded).
- Accounting-system or SII integrations (backlog).
- Offline capture with later synchronization (backlog).

---

## Assumptions

All assumptions below replace an unanswered client question and are recorded with full
rationale in `docs/ASSUMPTIONS.md`, indexed as A-001…A-0NN, so that each can be reversed
cheaply once the client responds.

- The six cost categories observed in the workbook are treated as a fixed, system-wide
  taxonomy for v0 (A-001).
- Factoring is modelled as a single discount amount on project income, not as a financing
  product (A-002).
- The empty `PAGOS` sheet is interpreted as the intent behind the Remuneraciones flow, and is
  not implemented as a separate ledger (A-003).
- The product targets roughly ten concurrent projects, not thousands (A-004).
- Chile-only: CLP, 19% IVA, Factura/Boleta semantics (A-005).
- Payer entities are user-managed and may be added at any time (A-006).
- Spreadsheet rows with category `REM` and supplier `CONSTRUCTORA` are migrated as
  Remuneraciones, not as Boletas, with the worker name parsed from the detail text (A-007).
- Gross margin is split evenly across the project's declared partner count, as the workbook
  does (A-008).
- v0 runs unauthenticated as a single implicit company (A-009).

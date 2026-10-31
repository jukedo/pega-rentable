# Pega Rentable Constitution

Pega Rentable is a cost-control and profitability platform for small Chilean construction
companies ("pymes constructoras"). It replaces the one-Excel-workbook-per-contract process
that these companies use today.

This constitution governs the **v0 validation prototype**. It is intentionally narrow: v0
exists to prove that digitalizing the founding client's real process removes his daily pain,
not to win a market.

## Core Principles

### I. Faithful to the Spreadsheet Process (NON-NEGOTIABLE)

The source of truth for v0 behaviour is the client's real workbook
(`000 CONTROL PROTECCIONES METALICAS MUNI SERENA.xlsx`), not our idea of how construction
accounting "should" work.

- Every field the client already captures must survive into the product.
- Every total the product computes must reconcile, to the peso, with the totals the client
  computes by hand in `EERR` and `CONTROL DE GASTOS`.
- We do not invent workflow steps the client never asked for.
- When the spreadsheet and "best practice" disagree, the spreadsheet wins in v0.

Rationale: the client's trust is earned by showing him his own numbers, correctly, faster.

### II. Capture Speed Over Feature Breadth

The single most important interaction is logging an expense. Expenses happen daily, on site,
on a phone.

- Expense entry must be reachable in one tap/click from anywhere in the app.
- The form must never block on optional data (RUT, folio, payment method, notes are optional).
- VAT must be derived automatically from the net amount, with manual override always allowed.
- Any feature that slows down expense capture is wrong, however useful it looks on a roadmap.

### III. Three Document Realities, Never Conflated

The product recognizes exactly three ways money leaves a project:

1. **Factura** — a tax invoice with VAT and a supplier.
2. **Boleta** — a receipt without recoverable VAT.
3. **Remuneración** — an informal worker payment ("pagarle al viejo"): no tax document at
   all, just a bank transfer to a named person.

Remuneraciones are a first-class record type with their own model, their own entry form, and
their own line in the financial summary. They must never be stored as a Factura or Boleta,
even though today's spreadsheet is forced to record them as `BOLETA` rows for lack of a
better column.

### IV. Every Peso Has a Payer

In a pyme constructora there is no company credit card. Partners and related entities
("MAURO", "CESAR", "EDP") fund the work out of their own pockets, and reconciling that later
is a real and painful part of the business.

- Every expense and every remuneración records which payer entity actually funded it.
- The financial summary always breaks spend down by payer entity.
- v0 **records and reports** this attribution. v0 does **not** compute the partner
  settlement (`CUADRATURA`) — that logic is contract-specific and unvalidated.

### V. Documentary Backup Is Part of the Record

A photo of the factura, or a screenshot of the transfer, is not an attachment — it is the
evidence that the entry is real.

- Any expense or remuneración can carry one or more attachments (image or PDF).
- Attachments are retrievable for as long as the record exists.
- Attachments are never required to create a record (a photo can be added later, from the
  office, when signal allows).

### VI. v0 Is a Prototype, and Says So

v0 runs for a single tenant with no authentication and local file storage. This is a
deliberate, documented choice, not an oversight.

- The data model is already shaped for the multi-tenant v1 (companies own projects; payer
  entities link to companies many-to-many), so v1 does not require a rewrite.
- Nothing in v0 may be presented as production-ready, secure, or multi-customer.
- Every assumption taken autonomously in place of a client answer is recorded in
  `docs/ASSUMPTIONS.md` with its rationale, so it can be challenged and reversed cheaply.

## Technical Constraints

- **Language of the codebase**: English only — identifiers, comments, commit messages,
  file names. The user-facing interface is Spanish (Chilean), because the users are Chilean.
- **Money**: Chilean pesos (CLP). Amounts are stored with decimal precision because the
  client's own spreadsheet carries fractional pesos from VAT splits, and v0 must reconcile
  with it exactly. Display rounds to whole pesos.
- **VAT**: 19% (Chilean IVA), applied to Facturas. Boletas and Remuneraciones carry no
  recoverable VAT.
- **Brand**: the product is "Pega Rentable". Primary brand colour is `#00817f`.
- **Responsiveness**: the UI must be usable one-handed on a phone in the field and
  comfortable on a desktop in the office. Mobile is the design default, not an adaptation.
- **Runnability**: a developer must be able to clone the repository and have the full
  prototype running with a documented, short command sequence and no cloud dependencies.

## Development Workflow

- Spec-driven: constitution → specification → plan → tasks → implementation.
- The baseline dataset extracted from the client's workbook
  (`docs/source-data/excel-baseline.json`) is seeded on first run, so the prototype is never
  demoed empty and the EERR figures can be checked against the original.
- Reconciliation is the acceptance test: the seeded project must reproduce the workbook's
  totals (gasto bruto 4.898.934,77; utilidad total 6.620.544,75; and the per-category and
  per-payer breakdowns) before the prototype is considered working.

## Governance

This constitution supersedes convenience. Amendments require updating this document and
noting the change in `docs/ASSUMPTIONS.md` when they stem from an unanswered client question.

Complexity must justify itself against Principle II: if it does not make capturing or
understanding project money faster, it does not belong in v0.

**Version**: 1.0.0 | **Ratified**: 2025-10-31 | **Last Amended**: 2025-10-31

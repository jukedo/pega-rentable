# Data Model: Pega Rentable v0

All tables carry `id` (uint, primary key), `created_at` and `updated_at`. Monetary fields are
`float64` to preserve the fractional pesos present in the client's workbook.

## companies

The construction business. v0 seeds exactly one, but projects hang off it so that v1
multi-tenancy is additive.

| Field | Type | Notes |
|---|---|---|
| name | string | Required |
| tax_id | string | RUT, optional in v0 |

## payer_entities

A partner or related entity that actually funds spend (MAURO, CESAR, EDP).

| Field | Type | Notes |
|---|---|---|
| name | string | Required, the label used in the UI |
| short_code | string | Unique; matches the workbook's `EMPRESA PAGADORA` values |
| kind | string | `partner` or `company` |
| active | bool | Soft retirement; never deleted once referenced |

## company_payer_entities

Join table implementing the many-to-many relationship required by HLR §8 and A-006.

| Field | Type |
|---|---|
| company_id | uint |
| payer_entity_id | uint |

## cost_categories

The fixed v0 taxonomy (A-001).

| Field | Type | Notes |
|---|---|---|
| code | string | Unique: `REM`, `MAT`, `EQUI`, `S/C`, `GG`, `VIATICOS` |
| name | string | Spanish display name |
| sort_order | int | Display order in the summary |

## projects

One contract/obra, which is also the cost centre.

| Field | Type | Notes |
|---|---|---|
| company_id | uint | Owner |
| name | string | Required |
| code | string | Cost centre code, e.g. `MLS` |
| client_name | string | Who contracted the work |
| contract_net_amount | float64 | Required |
| contract_vat_amount | float64 | Derived at 19%, overridable |
| factoring_discount | float64 | Default 0 (A-002) |
| partner_count | int | Default 2; used for the per-partner margin (A-008) |
| start_date | date | Optional |
| status | string | `active` or `closed` |

Derived, not stored: `recognized_income = contract_net_amount + contract_vat_amount −
factoring_discount` (A-011).

## expenses

An invoiced or receipted purchase. Never holds a worker payment (Principle III).

| Field | Type | Notes |
|---|---|---|
| project_id | uint | Required |
| cost_category_id | uint | Required |
| payer_entity_id | uint | Required (Principle IV) |
| expense_date | date | Required |
| supplier | string | Optional |
| supplier_tax_id | string | RUT, optional |
| document_type | string | `FACTURA` or `BOLETA`; required |
| document_number | string | Folio, optional |
| description | string | Optional |
| net_amount | float64 | Required |
| vat_amount | float64 | Derived at 19% for facturas, 0 for boletas; overridable |
| total_amount | float64 | Always `net_amount + vat_amount` |
| payment_status | string | `PAGADO` or `POR_PAGAR` (A-012) |
| payment_method | string | e.g. TENPO, DEBITO, TC EDWARDS; optional |
| notes | string | Optional |

## remunerations

An informal worker payment. No document type, no VAT, by design.

| Field | Type | Notes |
|---|---|---|
| project_id | uint | Required |
| payer_entity_id | uint | Required |
| payment_date | date | Required |
| worker_name | string | Required |
| amount | float64 | Required |
| description | string | Optional |
| payment_status | string | `PAGADO` or `POR_PAGAR` |
| payment_method | string | Optional |
| notes | string | Optional |

Remuneraciones always count toward the `REM` category in the summary; the category is implicit
rather than selectable, which is what prevents misfiling.

## attachments

Polymorphic documentary backup (Principle V).

| Field | Type | Notes |
|---|---|---|
| owner_type | string | `expense` or `remuneration` |
| owner_id | uint | Id within that type |
| file_name | string | Stored name on disk |
| original_name | string | What the user uploaded |
| mime_type | string | Images and PDF only |
| size_bytes | int64 | Capped at 10 MB |

## budget_lines

The lightweight `Presup` equivalent.

| Field | Type | Notes |
|---|---|---|
| project_id | uint | Required |
| concept | string | e.g. SOLDADOR, ANDAMIOS |
| unit | string | e.g. `día` |
| unit_cost | float64 | Required |
| quantity | float64 | Required |
| planned_total | float64 | `unit_cost × quantity` |

## Computed: project summary

Not a table. Produced by the summary service from the records above:

- `recognized_income`
- `gross_spend` = all expense totals + all remuneration amounts
- `gross_margin` = `recognized_income − gross_spend`
- `margin_per_partner` = `gross_margin / partner_count`
- `by_category[]` — amount and share per cost category, with remuneraciones folded into `REM`
- `by_payer[]` — amount and share per payer entity
- `by_document_type[]` — net, VAT and total for FACTURA, BOLETA and REMUNERACION
- `paid_amount` and `pending_amount`
- `budget_planned_total` and the variance against actual spend

## Relationships

```
Company 1─n Project 1─n Expense        n─1 CostCategory
                   │                   n─1 PayerEntity
                   ├─n Remuneration    n─1 PayerEntity
                   └─n BudgetLine
Company n─n PayerEntity
Expense | Remuneration 1─n Attachment  (polymorphic)
```

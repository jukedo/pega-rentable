# API Contracts: Pega Rentable v0

Base URL: `http://localhost:8080/api`
All payloads are JSON. No authentication in v0 (A-009).
Dates are `YYYY-MM-DD`. Amounts are JSON numbers with decimals preserved.

## Conventions

- `201` on creation, `200` on read/update, `204` on delete.
- Validation failures return `400` with `{"error": "<message in Spanish>"}`.
- Unknown ids return `404`.

---

## Health

### `GET /api/health`
`200` → `{"status": "ok", "version": "v0"}`

---

## Catalogs

### `GET /api/cost-categories`
`200` → array of `{id, code, name, sortOrder}`

### `GET /api/payer-entities`
`200` → array of `{id, name, shortCode, kind, active}`

### `POST /api/payer-entities`
Body: `{name, shortCode, kind?}` → `201` with the created entity.

---

## Projects

### `GET /api/projects`
Query: `status` (`active` | `closed` | omitted for all)
`200` → array of project summaries:
```json
[{
  "id": 1,
  "name": "PROTECCIONES METALICAS MUNI SERENA",
  "code": "MLS",
  "clientName": "ILUSTRE MUNICIPALIDAD DE LA SERENA",
  "status": "active",
  "contractNetAmount": 10199408,
  "recognizedIncome": 11519479.52,
  "grossSpend": 4898934.77,
  "grossMargin": 6620544.75
}]
```

### `POST /api/projects`
Body:
```json
{
  "name": "string",
  "code": "string",
  "clientName": "string",
  "contractNetAmount": 0,
  "contractVatAmount": 0,
  "factoringDiscount": 0,
  "partnerCount": 2,
  "startDate": "2025-08-01"
}
```
`contractVatAmount` is optional; when omitted it is derived at 19%.
→ `201` with the project.

### `GET /api/projects/:id`
`200` → the full project record.

### `PUT /api/projects/:id`
Same body as create. → `200`.

### `POST /api/projects/:id/close`
→ `200` with the project in `closed` status.

### `GET /api/projects/:id/summary`
The EERR. → `200`:
```json
{
  "projectId": 1,
  "recognizedIncome": 11519479.52,
  "contractNetAmount": 10199408,
  "contractVatAmount": 1937887.52,
  "factoringDiscount": 617816,
  "grossSpend": 4898934.77,
  "grossMargin": 6620544.75,
  "marginPercent": 57.47,
  "partnerCount": 2,
  "marginPerPartner": 3310272.38,
  "paidAmount": 4898934.77,
  "pendingAmount": 0,
  "byCategory": [
    {"code": "REM", "name": "Remuneraciones", "amount": 2267500, "share": 46.29}
  ],
  "byPayer": [
    {"payerEntityId": 2, "name": "MAURO", "amount": 2018876.04, "share": 41.21}
  ],
  "byDocumentType": [
    {"documentType": "FACTURA", "netAmount": 1893119.13, "vatAmount": 359692.64, "totalAmount": 2252811.77, "count": 20}
  ],
  "budgetPlannedTotal": 1112000,
  "expenseCount": 38,
  "remunerationCount": 13
}
```

---

## Expenses

### `GET /api/projects/:projectId/expenses`
Query filters: `categoryId`, `payerEntityId`, `documentType`, `paymentStatus`.
`200` → array of expenses, each embedding `category`, `payerEntity` and `attachments`.

### `POST /api/projects/:projectId/expenses`
Body:
```json
{
  "expenseDate": "2025-08-14",
  "costCategoryId": 2,
  "payerEntityId": 3,
  "documentType": "FACTURA",
  "supplier": "SODIMAC",
  "supplierTaxId": "96.792.430-K",
  "documentNumber": "123456",
  "description": "Discos de corte",
  "netAmount": 100000,
  "vatAmount": null,
  "paymentStatus": "PAGADO",
  "paymentMethod": "DEBITO",
  "notes": ""
}
```
Required: `expenseDate`, `costCategoryId`, `payerEntityId`, `documentType`, `netAmount`
(FR-009). When `vatAmount` is null it is derived: 19% of net for `FACTURA`, 0 for `BOLETA`.
`totalAmount` is always computed server-side.
→ `201`.

### `PUT /api/expenses/:id` → `200`
### `DELETE /api/expenses/:id` → `204`

---

## Remunerations

### `GET /api/projects/:projectId/remunerations`
Query filters: `payerEntityId`, `paymentStatus`.
`200` → array, each embedding `payerEntity` and `attachments`.

### `POST /api/projects/:projectId/remunerations`
Body:
```json
{
  "paymentDate": "2025-08-14",
  "payerEntityId": 3,
  "workerName": "FRANKLIN",
  "amount": 250000,
  "description": "Pago semana 2",
  "paymentStatus": "PAGADO",
  "paymentMethod": "TENPO",
  "notes": ""
}
```
Required: `paymentDate`, `payerEntityId`, `workerName`, `amount`.
No document type and no VAT are accepted — sending them is ignored (Principle III).
→ `201`.

### `PUT /api/remunerations/:id` → `200`
### `DELETE /api/remunerations/:id` → `204`

---

## Attachments

### `POST /api/attachments`
`multipart/form-data` with fields `ownerType` (`expense` | `remuneration`), `ownerId`, and
`file`. Accepts `image/*` and `application/pdf`, up to 10 MB.
→ `201` → `{id, ownerType, ownerId, originalName, mimeType, sizeBytes, url}`

### `GET /api/attachments/:id/file`
`200` → the raw file with its stored content type.

### `DELETE /api/attachments/:id`
→ `204`. Also removes the file from disk.

---

## Budget

### `GET /api/projects/:projectId/budget-lines`
`200` → array of `{id, concept, unit, unitCost, quantity, plannedTotal}`

### `POST /api/projects/:projectId/budget-lines`
Body: `{concept, unit, unitCost, quantity}`. `plannedTotal` is computed. → `201`

### `PUT /api/budget-lines/:id` → `200`
### `DELETE /api/budget-lines/:id` → `204`

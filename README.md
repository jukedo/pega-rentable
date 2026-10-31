# Pega Rentable

Control de costos y rentabilidad por obra para pymes constructoras chilenas.

Hoy una constructora chica lleva cada contrato en una planilla Excel aparte y arma el estado
de resultados a mano. **Pega Rentable** reemplaza esa planilla: los gastos se registran una
sola vez, desde el teléfono en terreno, y el EERR se genera solo.

> **Prototipo v0.** Es una versión de validación con un cliente fundador. Corre sin
> autenticación, con una sola empresa y base de datos local. No es un producto en producción.

---

## Cómo correrlo

Necesitas **Go 1.25+** y **Node.js 20+**. Nada más: ni Docker, ni base de datos, ni cuentas
en la nube.

### 1. Backend

```bash
cd backend
go run ./cmd/server
```

Queda escuchando en `http://localhost:8099`. En el primer arranque crea la base SQLite en
`backend/data/` y carga el set de datos real extraído de la planilla del cliente.

### 2. Frontend

En otra terminal:

```bash
cd frontend
npm install
npm run dev
```

Abre `http://localhost:5173`. Vite redirige `/api` al backend, así que no hay que configurar
nada más.

### Verificar que los números cuadran

```bash
cd backend
go test ./...
```

El test de conciliación compara lo que calcula el sistema contra las cifras que el cliente
calcula a mano en su planilla. Si alguna difiere, falla.

---

## Qué hace el v0

| Módulo | Qué resuelve |
|---|---|
| **Obras** | Cada contrato es su propio centro de costo, con su contrato, su factoring y sus socios |
| **Gastos** | Registro rápido de facturas y boletas, con IVA calculado automáticamente y editable |
| **Remuneraciones** | Pagos a los trabajadores como tipo de registro propio: sin IVA, sin documento tributario, con nombre de la persona |
| **Respaldos** | Foto o PDF adjunto a cualquier gasto o pago, siempre opcional y siempre recuperable |
| **EERR** | Estado de resultados generado solo: ingreso, gasto bruto, utilidad, utilidad por socio, y desglose por categoría, por pagador y por tipo de documento |
| **Presupuesto** | Las líneas planificadas de la hoja `Presup`, comparadas contra el gasto real |

Lo que **no** está en el v0 (y por qué) está en
[`specs/001-v0-expense-control/spec.md`](specs/001-v0-expense-control/spec.md#out-of-scope-for-v0):
costos proyectados, cuadratura automática entre socios, OCR de documentos, multiempresa y
permisos.

---

## Decisiones que tomamos sin el cliente

El cliente no alcanzó a responder las preguntas abiertas del documento de requerimientos.
Para poder construir el prototipo, cada una se resolvió pensando en una pyme constructora
chilena, y **todas quedaron documentadas y son reversibles**:

👉 **[`docs/ASSUMPTIONS.md`](docs/ASSUMPTIONS.md)**

Las más importantes:

- **A-007** — Las filas de la planilla con categoría `REM` se migran como *Remuneraciones*, no
  como boletas. El criterio es la categoría, no el proveedor.
- **A-002** — El factoring es un descuento único sobre el ingreso, no un producto financiero.
- **A-003** — La hoja vacía `PAGOS` se interpreta como la intención detrás del flujo de
  Remuneraciones.
- **A-009** — El v0 corre sin login ni permisos, con una empresa implícita.

---

## Stack y por qué

| Capa | Tecnología | Razón |
|---|---|---|
| Frontend | React 19 + TypeScript + Vite + Tailwind CSS 4 | El stack más usado y demandado hoy; Vite recarga en milisegundos; Tailwind hace que el diseño mobile-first sea cuestión de clases |
| Estado servidor | TanStack Query | Cada escritura invalida el resumen financiero automáticamente, que es justo lo que el producto promete |
| Backend | Go + Echo + GORM | Binario único sin dependencias, arranque instantáneo, y escala sin sorpresas cuando esto sea multiempresa |
| Base de datos | SQLite embebida (driver Go puro, sin CGO) | Corre sin instalar nada; migrar a PostgreSQL en v1 es cambiar el driver |
| Archivos | Disco local | Sin nube para el v0; la capa está aislada para cambiarla por S3 |

El código y sus comentarios están **en inglés**; la interfaz, **en español chileno**.

---

## Estructura

```
pega-rentable/
├── backend/                 API en Go
│   ├── cmd/server/          Punto de entrada
│   └── internal/
│       ├── models/          Entidades
│       ├── handlers/        Endpoints HTTP
│       ├── services/        Cálculo del EERR + test de conciliación
│       ├── seed/            Carga del set de datos real
│       ├── money/           Reglas de IVA y redondeo
│       ├── database/        Conexión y migraciones
│       └── config/          Configuración
├── frontend/                SPA en React
│   └── src/
│       ├── features/        Pantallas por dominio
│       ├── components/      UI compartida
│       ├── hooks/           Consultas y mutaciones
│       ├── api/             Cliente HTTP
│       └── lib/             Formato de moneda y fechas
├── docs/
│   ├── ASSUMPTIONS.md       Supuestos resueltos sin el cliente
│   └── source-data/         Datos extraídos de la planilla original
└── specs/001-v0-expense-control/
    ├── spec.md              Especificación funcional
    ├── plan.md              Plan técnico
    ├── data-model.md        Modelo de datos
    ├── tasks.md             Desglose de tareas
    └── contracts/api.md     Contratos de la API
```

Los principios que guían el producto están en
[`.specify/memory/constitution.md`](.specify/memory/constitution.md).

---

## Configuración opcional

| Variable | Default | Para qué |
|---|---|---|
| `PR_PORT` | `8099` | Puerto del backend |
| `PR_DATABASE_PATH` | `data/pega-rentable.db` | Ubicación de la base |
| `PR_UPLOAD_DIR` | `data/uploads` | Dónde se guardan los respaldos |
| `PR_MAX_UPLOAD_BYTES` | `10485760` | Tamaño máximo por archivo |
| `PR_SEED` | `true` | Cargar el set de datos inicial |

Para partir de cero: borra `backend/data/` y vuelve a levantar el servidor.

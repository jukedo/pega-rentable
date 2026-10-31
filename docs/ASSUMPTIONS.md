# Supuestos Resueltos Automáticamente — Pega Rentable v0

El cliente no alcanzó a responder las preguntas abiertas del documento de Requerimientos de
Alto Nivel (HLR §9.1). Para poder construir el prototipo v0 de forma autónoma, cada pregunta
fue resuelta tomando como criterio el contexto habitual de una **pyme constructora chilena**.

Este documento existe para que **cada decisión sea reversible**: está escrito en español para
poder revisarlo directamente con el cliente, aunque todo el código y sus comentarios estén en
inglés.

| Estado | Significado |
|---|---|
| 🟡 Por validar | Decidido por nosotros, pendiente de confirmación del cliente |
| 🟢 Confirmado | El cliente lo confirmó explícitamente |

Todos los supuestos de este documento están 🟡 **Por validar**.

---

## A-001 · Taxonomía de categorías de costo

**Pregunta abierta (HLR §9.1-2):** ¿Las categorías actuales (REM, MAT, EQUI, S/C, GG,
VIATICOS) son estándar para todas las obras o cambian según el contrato?

**Decisión:** En v0 las seis categorías son fijas y compartidas por todo el sistema, con su
sigla y su nombre completo:

| Sigla | Nombre | Observación |
|---|---|---|
| REM | Remuneraciones | Pagos a trabajadores |
| MAT | Materiales | |
| EQUI | Equipos | Arriendo y compra de equipamiento |
| S/C | Subcontrato | Sin uso en la planilla base, pero declarada |
| GG | Gastos Generales | |
| VIATICOS | Viáticos | Sin uso en la planilla base, pero declarada |

**Razón:** Las seis aparecen declaradas en el resumen de `CONTROL DE GASTOS` aunque dos de
ellas tengan total 0, lo que sugiere que el cliente ya las trata como un catálogo estable y no
como algo que redefine por obra. Además, una taxonomía fija permite comparar rentabilidad
entre contratos, que es justamente el valor que el cliente busca.

**Qué cambia si el cliente responde distinto:** Si las categorías varían por obra o por
empresa, se agrega una tabla de categorías por empresa (ya contemplado como trabajo de v1).
El modelo actual ya guarda la categoría como entidad separada, no como texto, así que el
cambio es aditivo.

---

## A-002 · Tratamiento del IVA y del factoring

**Pregunta abierta (HLR §9.1-4):** ¿Qué tan estricto debe ser el manejo de IVA y del descuento
por factoring? ¿Es recurrente?

**Decisión:**

1. El IVA se calcula automáticamente al 19% sobre el monto neto **solo en facturas**. En
   boletas el IVA es 0. En remuneraciones no existe IVA.
2. El IVA calculado **siempre es editable**, porque la planilla del cliente contiene facturas
   cuyo IVA no es exactamente el 19% del neto (redondeos del emisor).
3. El factoring se modela como **un único monto de descuento sobre el ingreso del proyecto**,
   no como un producto financiero con tasa, plazo ni documentos asociados.
4. El ingreso reconocido del proyecto es: `contrato neto + IVA − descuento factoring`.

**Razón:** La planilla aplica el factoring como una sola línea ("c/dscto Factoring" de
$617.816) que reduce el ingreso. Modelarlo como producto financiero sería inventar un proceso
que el cliente no describió. El IVA editable es obligatorio: sin eso, el prototipo no cuadra
con la planilla real al peso.

**Qué cambia si el cliente responde distinto:** Si el factoring es recurrente y necesita
seguimiento (tasa, fecha de giro, facturas cedidas), pasa a ser una entidad propia en v1.

---

## A-003 · Qué significaba la hoja `PAGOS`

**Pregunta abierta (HLR §9.1-5):** La hoja `PAGOS` está vacía. ¿Qué pretendía registrar y se
superpone con el flujo de Remuneraciones?

**Decisión:** Se interpreta que `PAGOS` iba a ser el registro de los pagos a "los viejos", es
decir, exactamente lo que en Pega Rentable resuelve el flujo de **Remuneraciones**. No se
construye un libro de pagos separado en v0.

**Razón:** Es la única lectura coherente con el resto del libro: los pagos a trabajadores hoy
se registran forzadamente como filas `REM` en `CONTROL DE GASTOS`, usando `BOLETA` como tipo de
documento aunque no exista boleta alguna. La hoja vacía parece ser un intento abandonado de
separar justamente eso. El cliente ya describió este dolor de forma explícita.

**Qué cambia si el cliente responde distinto:** Si `PAGOS` era un control de caja o de
transferencias bancarias independiente del costo de obra, se agrega como módulo propio.

---

## A-004 · Escala esperada

**Pregunta abierta (HLR §9.1-6):** ¿Cuántos contratos y usuarios simultáneos se esperan?

**Decisión:** v0 se dimensiona para **una empresa, del orden de 10 proyectos activos, pocos
miles de gastos y un puñado de usuarios concurrentes**.

**Razón:** El cliente mencionó tener entre 5 y 6 contratos activos en temporada alta
(agosto–septiembre). Dimensionar para eso mantiene el prototipo simple y ejecutable sin
infraestructura. La decisión afecta el almacenamiento elegido (SQLite embebido), no el modelo
de datos ni la lógica de negocio.

**Qué cambia si el cliente responde distinto:** El cambio es de infraestructura, no de
producto: se reemplaza el motor de base de datos por PostgreSQL. El código de acceso a datos
está escrito contra un ORM precisamente para que ese cambio sea un cambio de driver.

---

## A-005 · Moneda y localización

**Pregunta abierta (HLR §9.1-9):** ¿Solo CLP o se diseña desde ya para otros mercados de
Latinoamérica?

**Decisión:** v0 es **solo Chile**: pesos chilenos, IVA 19%, semántica de Factura y Boleta,
RUT como identificador tributario, formato de fecha y de número chileno.

**Razón:** El valor de v0 es demostrarle a *este* cliente que sus números cuadran. Abstraer
monedas e impuestos ahora agregaría complejidad sin ningún usuario que la pida.

**Nota de implementación:** La tasa de IVA está en una sola constante del backend y los
montos se almacenan con decimales, de modo que internacionalizar más adelante no implica
migrar datos.

---

## A-006 · Ciclo de vida de las entidades pagadoras

**Pregunta abierta (HLR §9.1-10):** ¿Las "empresas pagadoras" son socios fijos o cambian por
contrato?

**Decisión:** Son **administrables por el usuario**: se pueden crear en cualquier momento,
quedan disponibles para todos los proyectos de la empresa, y no se eliminan si ya tienen
gastos asociados. La relación entre entidad pagadora y empresa se modela **N a N** desde el
inicio, tal como se definió en el HLR §8.

**Razón:** En la planilla base aparecen tres (MAURO, CESAR, EDP) y dos de ellas son personas,
no empresas. Es razonable que aparezcan socios ocasionales por obra. El modelo N a N no cuesta
nada ahora y evita una migración cuando llegue el escenario de un socio que participa en dos
empresas distintas.

**Qué cambia si el cliente responde distinto:** Nada estructural. Si resultan ser fijos por
contrato, basta con filtrar la lista por proyecto.

---

## A-007 · Migración de las filas `REM` como Remuneraciones

**Pregunta abierta:** Derivada del dolor descrito por el cliente ("pagarle al viejo"), no de
una pregunta numerada.

**Decisión:** Al cargar la planilla base, las filas con categoría `REM` **y** proveedor
`CONSTRUCTORA` se migran como **Remuneraciones**, no como boletas. El nombre del trabajador se
extrae del campo `DETALLE` (por ejemplo "PAGO WILSON" → Wilson, "SUELDOS SOLDADOR" →
Soldador). El resto de las filas con proveedor `CONSTRUCTORA` pero con otra categoría (póliza
de seguro, almuerzos, comisión de préstamo) **se mantienen como boletas reales**.

**Razón:** El discriminador correcto es la **categoría**, no el proveedor. "CONSTRUCTORA" es
simplemente lo que el cliente escribe cuando el gasto no tiene un proveedor externo. Confundir
ambos casos rompería el principio III de la constitución (nunca mezclar Factura, Boleta y
Remuneración) y además distorsionaría el desglose por tipo de documento.

**Qué cambia si el cliente responde distinto:** Si algunas de esas filas sí tenían boleta
real, se reclasifican individualmente. El total del proyecto no cambia en ningún caso.

---

## A-008 · Reparto de la utilidad entre socios

**Pregunta abierta:** Implícita en la hoja `CUADRATURa`, que queda fuera de v0.

**Decisión:** La utilidad se divide **en partes iguales** entre la cantidad de socios
declarada en el proyecto (2 en la obra base). v0 **solo muestra** ese reparto; no calcula
compensaciones entre socios ni préstamos ni diferencias de IVA.

**Razón:** Es exactamente lo que hace la planilla: utilidad total $6.620.544,75 dividida en
dos, $3.310.272,38 por socio. La lógica real de compensación de `CUADRATURa` es específica de
cada contrato y el propio cliente la resuelve caso a caso, así que modelarla sin validación
sería inventar.

---

## A-009 · Autenticación y multiempresa en v0

**Pregunta abierta (HLR §9.1-1 y §9.1-11):** Roles y permisos, y criterio de éxito de v0.

**Decisión:** v0 corre **sin autenticación**, con una sola empresa implícita, y los archivos
adjuntos se guardan en el disco local. No hay roles ni permisos.

**Razón:** v0 es un prototipo de validación que se demuestra al cliente, no un producto en
producción. Agregar login y permisos antes de validar el flujo central retrasaría justamente
lo que se quiere probar. El modelo de datos ya cuelga los proyectos de una empresa, de modo
que incorporar multiempresa y autenticación en v1 no exige rehacer nada.

**Qué cambia si el cliente responde distinto:** Nada del modelo. Se agrega una capa de
identidad y el filtro por empresa en las consultas.

---

## A-010 · Criterio de éxito de v0

**Pregunta abierta (HLR §9.1-11):** ¿Qué tiene que pasar para considerar exitoso el v0?

**Decisión:** v0 es exitoso si se cumplen dos condiciones:

1. **Fidelidad:** el proyecto cargado desde la planilla del cliente reproduce sus cifras al
   peso (gasto bruto $4.898.934,77, utilidad $6.620.544,75, y los desgloses por categoría y
   por entidad pagadora).
2. **Velocidad:** registrar un gasto completo desde el teléfono toma menos de 30 segundos.

**Razón:** La primera condición es lo que genera confianza — el cliente ve *sus* números. La
segunda es la única razón por la que dejaría la planilla. Cualquier otra métrica es prematura
mientras haya un solo usuario.

---

## A-011 · Ingresos del proyecto

**Pregunta abierta:** Derivada de la hoja `EERR`, que registra hitos (Anticipo, EDP1, EDP2).

**Decisión:** En v0 el ingreso del proyecto es **un solo monto**: el valor del contrato más
IVA, menos el descuento por factoring. Los estados de pago como hitos individuales quedan
comprometidos para v1 (HLR §6).

**Razón:** Para calcular rentabilidad basta el ingreso total reconocido. Los hitos importan
para el flujo de caja, que el cliente no puso como prioridad en esta etapa.

---

## A-012 · Estado de pago de los gastos

**Pregunta abierta:** Derivada de la columna `ESTADO` de `CONTROL DE GASTOS`.

**Decisión:** Un gasto puede estar **PAGADO** o **POR PAGAR**. Ambos cuentan en el gasto bruto
del proyecto, pero el resumen los muestra por separado.

**Razón:** Para rentabilidad, el costo se reconoce cuando se incurre, no cuando se paga. Pero
el cliente necesita ver cuánto debe todavía, que es información de caja. Mostrar ambos
satisface las dos lecturas sin tener que elegir.

---

## Decisiones técnicas documentadas

No son supuestos de negocio, pero se registran acá para que queden trazables.

| # | Decisión | Razón |
|---|---|---|
| T-001 | Frontend en React 19 + TypeScript + Vite + Tailwind CSS | Stack más demandado del mercado hoy; Vite da recarga instantánea para prototipar; Tailwind permite un diseño responsivo mobile-first sin escribir CSS a mano |
| T-002 | Backend en Go con Echo y GORM | Go compila a un binario único sin dependencias, arranca en milisegundos y escala sin sorpresas; es un stack muy demandado y distinto a lo que el usuario ya conoce |
| T-003 | SQLite embebido (driver Go puro, sin CGO) | El prototipo corre sin instalar ni configurar nada; al usar GORM, migrar a PostgreSQL en v1 es un cambio de driver |
| T-004 | Montos almacenados con decimales, no en pesos enteros | La planilla del cliente arrastra decimales desde los cálculos de IVA; redondear rompería la conciliación al peso |
| T-005 | Adjuntos en disco local | Sin dependencia de nube para v0; la interfaz de almacenamiento está aislada para cambiarla por S3 en v1 |
| T-006 | Código y comentarios en inglés, interfaz en español chileno | Requisito explícito del usuario |
| T-007 | Color base `#00817f` como paleta de marca | Requisito explícito del usuario |

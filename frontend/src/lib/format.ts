/** Formatting and labels for the Chilean audience of this product. */

const clp = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
})

const compact = new Intl.NumberFormat('es-CL', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

/** Money is stored with decimals for reconciliation, but always shown in whole pesos. */
export function formatMoney(amount: number): string {
  return clp.format(Math.round(amount))
}

export function formatCompactMoney(amount: number): string {
  return `$${compact.format(amount)}`
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1).replace('.', ',')}%`
}

export function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}

/** `YYYY-MM-DD` for date inputs and for the API. */
export function toInputDate(value: Date = new Date()): string {
  return value.toISOString().slice(0, 10)
}

export function isoDateOnly(value: string): string {
  return value.slice(0, 10)
}

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  PAGADO: 'Pagado',
  POR_PAGAR: 'Por pagar',
}

/** Badge tone per payment status; unknown/future statuses fall back to neutral
 * instead of defaulting to a wrong color. */
export const PAYMENT_STATUS_TONE: Record<string, 'positive' | 'warning' | 'neutral'> = {
  PAGADO: 'positive',
  POR_PAGAR: 'warning',
}

export function paymentStatusTone(status: string): 'positive' | 'warning' | 'neutral' {
  return PAYMENT_STATUS_TONE[status] ?? 'neutral'
}

export const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  FACTURA: 'Factura',
  BOLETA: 'Boleta',
  REMUNERACION: 'Remuneración',
}

/** Payment methods observed in the client's workbook, offered as suggestions. */
export const PAYMENT_METHODS = ['TENPO', 'DEBITO', 'TC EDWARDS', 'EFECTIVO', 'TRANSFERENCIA']

export const VAT_RATE = 0.19

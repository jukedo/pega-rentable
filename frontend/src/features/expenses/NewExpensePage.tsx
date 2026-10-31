import { type FormEvent, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  useCostCategories,
  useCreateExpense,
  usePayerEntities,
  useUploadAttachment,
} from '../../hooks/queries'
import { Button, Card, ErrorNote, Field, SectionTitle, inputClass } from '../../components/ui'
import { PAYMENT_METHODS, VAT_RATE, formatMoney, toInputDate } from '../../lib/format'
import type { DocumentType, PaymentStatus } from '../../types/api'

/**
 * Expense capture. Only five fields are required, the rest are folded away behind a
 * disclosure, and VAT is derived while the user types. The target is a complete record
 * in under thirty seconds, standing at a counter.
 */
export default function NewExpensePage() {
  const { projectId } = useParams()
  const id = Number(projectId)
  const navigate = useNavigate()

  const { data: categories } = useCostCategories()
  const { data: payers } = usePayerEntities()
  const createExpense = useCreateExpense(id)
  const uploadAttachment = useUploadAttachment(id)

  const [expenseDate, setExpenseDate] = useState(toInputDate())
  const [documentType, setDocumentType] = useState<DocumentType>('FACTURA')
  const [costCategoryId, setCostCategoryId] = useState('')
  const [payerEntityId, setPayerEntityId] = useState('')
  const [netAmount, setNetAmount] = useState('')
  const [vatOverride, setVatOverride] = useState('')
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('PAGADO')
  const [supplier, setSupplier] = useState('')
  const [supplierTaxId, setSupplierTaxId] = useState('')
  const [documentNumber, setDocumentNumber] = useState('')
  const [description, setDescription] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('')
  const [notes, setNotes] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [showDetails, setShowDetails] = useState(false)

  const net = Number(netAmount) || 0
  const derivedVat = documentType === 'FACTURA' ? Math.round(net * VAT_RATE) : 0
  const vat = vatOverride === '' ? derivedVat : Number(vatOverride) || 0
  const total = net + vat

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    const expense = await createExpense.mutateAsync({
      expenseDate,
      costCategoryId: Number(costCategoryId),
      payerEntityId: Number(payerEntityId),
      documentType,
      netAmount: net,
      vatAmount: vatOverride === '' ? null : Number(vatOverride),
      paymentStatus,
      supplier,
      supplierTaxId,
      documentNumber,
      description,
      paymentMethod,
      notes,
    })

    // The photo is optional and uploaded after the fact, so a weak signal never blocks
    // the record itself.
    if (file) {
      await uploadAttachment.mutateAsync({ ownerType: 'expense', ownerId: expense.id, file })
    }

    navigate(`/proyectos/${id}/gastos`)
  }

  return (
    <div className="mx-auto max-w-xl pb-16">
      <SectionTitle>Registrar gasto</SectionTitle>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Fecha" required>
              <input
                className={inputClass}
                type="date"
                value={expenseDate}
                onChange={(event) => setExpenseDate(event.target.value)}
                required
              />
            </Field>

            <Field label="Tipo de documento" required>
              <div className="grid grid-cols-2 gap-2">
                {(['FACTURA', 'BOLETA'] as DocumentType[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setDocumentType(option)}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors ${
                      documentType === option
                        ? 'border-brand-600 bg-brand-600 text-white'
                        : 'border-sand-300 bg-white text-brand-800 hover:bg-brand-50'
                    }`}
                  >
                    {option === 'FACTURA' ? 'Factura' : 'Boleta'}
                  </button>
                ))}
              </div>
            </Field>
          </div>

          <Field label="Categoría" required>
            <select
              className={inputClass}
              value={costCategoryId}
              onChange={(event) => setCostCategoryId(event.target.value)}
              required
            >
              <option value="">Selecciona…</option>
              {categories
                ?.filter((category) => category.code !== 'REM')
                .map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
            </select>
            <span className="mt-1 block text-xs text-brand-700/70">
              ¿Es un pago a un trabajador? Regístralo en Remuneraciones.
            </span>
          </Field>

          <Field label="¿Quién pagó?" required>
            <select
              className={inputClass}
              value={payerEntityId}
              onChange={(event) => setPayerEntityId(event.target.value)}
              required
            >
              <option value="">Selecciona…</option>
              {payers?.map((payer) => (
                <option key={payer.id} value={payer.id}>
                  {payer.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Monto neto" required>
            <input
              className={inputClass}
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              value={netAmount}
              onChange={(event) => setNetAmount(event.target.value)}
              required
            />
          </Field>

          {net > 0 && (
            <div className="rounded-xl bg-brand-50 p-3">
              <div className="flex items-center justify-between text-sm text-brand-800">
                <span>IVA ({documentType === 'FACTURA' ? '19%' : 'no aplica'})</span>
                <span className="tabular font-medium">{formatMoney(vat)}</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-base font-semibold text-brand-900">
                <span>Total</span>
                <span className="tabular">{formatMoney(total)}</span>
              </div>
              {documentType === 'FACTURA' && (
                <div className="mt-2.5">
                  <input
                    className="w-full rounded-lg border border-brand-200 bg-white px-2.5 py-1.5 text-sm"
                    type="number"
                    min="0"
                    step="1"
                    value={vatOverride}
                    onChange={(event) => setVatOverride(event.target.value)}
                    placeholder={`Corregir IVA si la factura dice otra cosa (${derivedVat})`}
                  />
                </div>
              )}
            </div>
          )}

          <Field label="Estado">
            <div className="grid grid-cols-2 gap-2">
              {(['PAGADO', 'POR_PAGAR'] as PaymentStatus[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setPaymentStatus(option)}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors ${
                    paymentStatus === option
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : 'border-sand-300 bg-white text-brand-800 hover:bg-brand-50'
                  }`}
                >
                  {option === 'PAGADO' ? 'Pagado' : 'Por pagar'}
                </button>
              ))}
            </div>
          </Field>

          <button
            type="button"
            onClick={() => setShowDetails((value) => !value)}
            className="w-full rounded-xl border border-dashed border-sand-300 py-2.5 text-sm font-medium text-brand-700 hover:bg-brand-50"
          >
            {showDetails ? 'Ocultar detalles' : 'Agregar proveedor, folio y notas (opcional)'}
          </button>

          {showDetails && (
            <div className="space-y-4 rounded-xl bg-sand-100/60 p-3">
              <Field label="Proveedor">
                <input
                  className={inputClass}
                  value={supplier}
                  onChange={(event) => setSupplier(event.target.value)}
                  placeholder="Sodimac"
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="RUT proveedor">
                  <input
                    className={inputClass}
                    value={supplierTaxId}
                    onChange={(event) => setSupplierTaxId(event.target.value)}
                    placeholder="96.792.430-K"
                  />
                </Field>
                <Field label="Folio">
                  <input
                    className={inputClass}
                    value={documentNumber}
                    onChange={(event) => setDocumentNumber(event.target.value)}
                  />
                </Field>
              </div>
              <Field label="Detalle">
                <input
                  className={inputClass}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Discos de corte"
                />
              </Field>
              <Field label="Medio de pago">
                <input
                  className={inputClass}
                  list="payment-methods"
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                />
                <datalist id="payment-methods">
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method} value={method} />
                  ))}
                </datalist>
              </Field>
              <Field label="Observaciones">
                <textarea
                  className={inputClass}
                  rows={2}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                />
              </Field>
            </div>
          )}

          <Field label="Foto del documento" hint="Puedes agregarla después, desde la oficina">
            <input
              className="w-full text-sm text-brand-800 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand-700"
              type="file"
              accept="image/*,application/pdf"
              capture="environment"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </Field>

          {createExpense.isError && <ErrorNote message={(createExpense.error as Error).message} />}

          <div className="flex gap-2 pt-1">
            <Button type="submit" disabled={createExpense.isPending} className="flex-1">
              {createExpense.isPending ? 'Guardando…' : 'Guardar gasto'}
            </Button>
            <Button variant="secondary" onClick={() => navigate(`/proyectos/${id}/gastos`)}>
              Cancelar
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

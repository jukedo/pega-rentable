import { type FormEvent, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  useCreateRemuneration,
  usePayerEntities,
  useUploadAttachment,
} from '../../hooks/queries'
import { Button, Card, ErrorNote, Field, SectionTitle, inputClass } from '../../components/ui'
import { PAYMENT_METHODS, formatMoney, toInputDate } from '../../lib/format'
import type { PaymentStatus } from '../../types/api'

/**
 * Paying "al viejo". No document type, no VAT, no supplier: this is a transfer to a
 * person, and the form says so. Keeping it separate is what stops a worker payment from
 * being filed as a boleta, which is what the spreadsheet is forced to do today.
 */
export default function NewRemunerationPage() {
  const { projectId } = useParams()
  const id = Number(projectId)
  const navigate = useNavigate()

  const { data: payers } = usePayerEntities()
  const createRemuneration = useCreateRemuneration(id)
  const uploadAttachment = useUploadAttachment(id)

  const [paymentDate, setPaymentDate] = useState(toInputDate())
  const [workerName, setWorkerName] = useState('')
  const [payerEntityId, setPayerEntityId] = useState('')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('PAGADO')
  const [paymentMethod, setPaymentMethod] = useState('')
  const [notes, setNotes] = useState('')
  const [file, setFile] = useState<File | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    const remuneration = await createRemuneration.mutateAsync({
      paymentDate,
      payerEntityId: Number(payerEntityId),
      workerName,
      amount: Number(amount) || 0,
      description,
      paymentStatus,
      paymentMethod,
      notes,
    })

    if (file) {
      await uploadAttachment.mutateAsync({
        ownerType: 'remuneration',
        ownerId: remuneration.id,
        file,
      })
    }

    navigate(`/proyectos/${id}/remuneraciones`)
  }

  return (
    <div className="mx-auto max-w-xl pb-16">
      <SectionTitle>Registrar pago a trabajador</SectionTitle>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Fecha del pago" required>
              <input
                className={inputClass}
                type="date"
                value={paymentDate}
                onChange={(event) => setPaymentDate(event.target.value)}
                required
              />
            </Field>
            <Field label="¿A quién le pagaste?" required>
              <input
                className={inputClass}
                value={workerName}
                onChange={(event) => setWorkerName(event.target.value)}
                placeholder="Franklin"
                required
              />
            </Field>
          </div>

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

          <Field label="Monto" required>
            <input
              className={inputClass}
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              required
            />
          </Field>

          {Number(amount) > 0 && (
            <div className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800">
              <div className="flex items-center justify-between font-semibold">
                <span>Total a cargar a la obra</span>
                <span className="tabular">{formatMoney(Number(amount))}</span>
              </div>
              <p className="mt-1 text-xs text-brand-700/80">
                Las remuneraciones no llevan IVA ni documento tributario.
              </p>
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

          <Field label="Detalle">
            <input
              className={inputClass}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Semana 2, jornada soldador"
            />
          </Field>

          <Field label="Medio de pago">
            <input
              className={inputClass}
              list="remuneration-payment-methods"
              value={paymentMethod}
              onChange={(event) => setPaymentMethod(event.target.value)}
            />
            <datalist id="remuneration-payment-methods">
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

          <Field label="Comprobante de transferencia" hint="Opcional, puedes subirlo después">
            <input
              className="w-full text-sm text-brand-800 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand-700"
              type="file"
              accept="image/*,application/pdf"
              capture="environment"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </Field>

          {createRemuneration.isError && (
            <ErrorNote message={(createRemuneration.error as Error).message} />
          )}

          <div className="flex gap-2 pt-1">
            <Button type="submit" disabled={createRemuneration.isPending} className="flex-1">
              {createRemuneration.isPending ? 'Guardando…' : 'Guardar pago'}
            </Button>
            <Button
              variant="secondary"
              onClick={() => navigate(`/proyectos/${id}/remuneraciones`)}
            >
              Cancelar
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

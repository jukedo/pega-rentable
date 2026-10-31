import { type FormEvent, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  useBudgetLines,
  useCreateBudgetLine,
  useDeleteBudgetLine,
  useProjectSummary,
} from '../../hooks/queries'
import { Button, Card, EmptyState, Field, Loading, SectionTitle, inputClass } from '../../components/ui'
import { formatMoney } from '../../lib/format'

/** The Presup equivalent: what we planned to spend, next to what we actually spent. */
export default function BudgetPage() {
  const { projectId } = useParams()
  const id = Number(projectId)

  const { data: lines, isLoading } = useBudgetLines(id)
  const { data: summary } = useProjectSummary(id)
  const createBudgetLine = useCreateBudgetLine(id)
  const deleteBudgetLine = useDeleteBudgetLine(id)

  const [concept, setConcept] = useState('')
  const [unit, setUnit] = useState('DIA')
  const [unitCost, setUnitCost] = useState('')
  const [quantity, setQuantity] = useState('')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    await createBudgetLine.mutateAsync({
      concept,
      unit,
      unitCost: Number(unitCost) || 0,
      quantity: Number(quantity) || 0,
    })
    setConcept('')
    setUnitCost('')
    setQuantity('')
  }

  const planned = summary?.budgetPlannedTotal ?? 0
  const actual = summary?.grossSpend ?? 0

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Presupuestado" value={formatMoney(planned)} />
        <StatCard label="Gasto real" value={formatMoney(actual)} />
        <StatCard
          label="Diferencia"
          value={formatMoney(planned - actual)}
          tone={planned - actual >= 0 ? 'positive' : 'negative'}
        />
      </div>

      <Card>
        <SectionTitle>Líneas presupuestadas</SectionTitle>

        {isLoading ? (
          <Loading />
        ) : !lines || lines.length === 0 ? (
          <EmptyState
            title="Sin presupuesto cargado"
            description="Agrega los conceptos que planificaste, como jornadas de soldador o arriendo de andamios."
          />
        ) : (
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[460px] text-sm">
              <thead>
                <tr className="border-b border-sand-200 text-left text-xs uppercase tracking-wide text-brand-700/60">
                  <th className="pb-2 font-medium">Concepto</th>
                  <th className="pb-2 text-right font-medium">Valor unitario</th>
                  <th className="pb-2 text-right font-medium">Cantidad</th>
                  <th className="pb-2 text-right font-medium">Total</th>
                  <th className="pb-2" />
                </tr>
              </thead>
              <tbody>
                {lines.map((line) => (
                  <tr key={line.id} className="border-b border-sand-100 last:border-0">
                    <td className="py-2.5 font-medium text-brand-900">{line.concept}</td>
                    <td className="tabular py-2.5 text-right">{formatMoney(line.unitCost)}</td>
                    <td className="tabular py-2.5 text-right text-brand-700">
                      {line.quantity} {line.unit}
                    </td>
                    <td className="tabular py-2.5 text-right font-semibold">
                      {formatMoney(line.plannedTotal)}
                    </td>
                    <td className="py-2.5 text-right">
                      <Button
                        variant="danger"
                        className="!px-2 !py-1 !text-xs"
                        onClick={() => deleteBudgetLine.mutate(line.id)}
                      >
                        Quitar
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle>Agregar línea</SectionTitle>
        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-4 sm:items-end">
          <Field label="Concepto" required>
            <input
              className={inputClass}
              value={concept}
              onChange={(event) => setConcept(event.target.value)}
              placeholder="Soldador"
              required
            />
          </Field>
          <Field label="Valor unitario" required>
            <input
              className={inputClass}
              type="number"
              min="0"
              step="1"
              value={unitCost}
              onChange={(event) => setUnitCost(event.target.value)}
              required
            />
          </Field>
          <Field label="Cantidad" required>
            <input
              className={inputClass}
              type="number"
              min="0"
              step="0.5"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              required
            />
          </Field>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
            <Field label="Unidad">
              <input
                className={inputClass}
                value={unit}
                onChange={(event) => setUnit(event.target.value)}
              />
            </Field>
          </div>
          <div className="sm:col-span-4">
            <Button type="submit" disabled={createBudgetLine.isPending}>
              {createBudgetLine.isPending ? 'Agregando…' : 'Agregar al presupuesto'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

function StatCard({
  label,
  value,
  tone = 'neutral',
}: {
  label: string
  value: string
  tone?: 'neutral' | 'positive' | 'negative'
}) {
  const valueTone =
    tone === 'positive' ? 'text-positive' : tone === 'negative' ? 'text-negative' : 'text-brand-950'
  return (
    <Card>
      <p className="text-xs uppercase tracking-wide text-brand-700/60">{label}</p>
      <p className={`tabular mt-1 text-xl font-semibold ${valueTone}`}>{value}</p>
    </Card>
  )
}

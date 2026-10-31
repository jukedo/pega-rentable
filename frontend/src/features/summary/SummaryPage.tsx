import { useParams } from 'react-router-dom'
import { useProjectSummary } from '../../hooks/queries'
import { Card, Loading, SectionTitle } from '../../components/ui'
import { DOCUMENT_TYPE_LABELS, formatMoney, formatPercent } from '../../lib/format'

/**
 * The generated EERR. Everything here is derived from the ledger on every request, so
 * it can never disagree with the records underneath — which was the whole complaint
 * about maintaining the summary by hand.
 */
export default function SummaryPage() {
  const { projectId } = useParams()
  const { data: summary, isLoading } = useProjectSummary(Number(projectId))

  if (isLoading || !summary) return <Loading />

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <HeadlineCard
          label="Ingreso reconocido"
          value={formatMoney(summary.recognizedIncome)}
          detail={`Contrato ${formatMoney(summary.contractNetAmount)} + IVA${
            summary.factoringDiscount > 0
              ? ` − factoring ${formatMoney(summary.factoringDiscount)}`
              : ''
          }`}
        />
        <HeadlineCard
          label="Gasto bruto"
          value={formatMoney(summary.grossSpend)}
          detail={`${summary.expenseCount} gastos · ${summary.remunerationCount} remuneraciones`}
        />
        <HeadlineCard
          label="Utilidad"
          value={formatMoney(summary.grossMargin)}
          detail={`Margen ${formatPercent(summary.marginPercent)} · ${formatMoney(
            summary.marginPerPartner,
          )} por socio`}
          tone={summary.grossMargin >= 0 ? 'positive' : 'negative'}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <SectionTitle>Gasto por categoría</SectionTitle>
          <ul className="space-y-3">
            {summary.byCategory.map((category) => (
              <li key={category.code}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium text-brand-900">{category.name}</span>
                  <span className="tabular text-sm font-semibold text-brand-950">
                    {formatMoney(category.amount)}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-sand-200">
                    <div
                      className="h-full rounded-full bg-brand-500"
                      style={{ width: `${Math.min(category.share, 100)}%` }}
                    />
                  </div>
                  <span className="tabular w-12 text-right text-xs text-brand-700/60">
                    {formatPercent(category.share)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <SectionTitle>Quién puso la plata</SectionTitle>
          {summary.byPayer.length === 0 ? (
            <p className="text-sm text-brand-700/70">Todavía no hay gastos registrados.</p>
          ) : (
            <ul className="space-y-3">
              {summary.byPayer.map((payer) => (
                <li key={payer.payerEntityId}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-sm font-medium text-brand-900">{payer.name}</span>
                    <span className="tabular text-sm font-semibold text-brand-950">
                      {formatMoney(payer.amount)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-sand-200">
                      <div
                        className="h-full rounded-full bg-brand-700"
                        style={{ width: `${Math.min(payer.share, 100)}%` }}
                      />
                    </div>
                    <span className="tabular w-12 text-right text-xs text-brand-700/60">
                      {formatPercent(payer.share)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 rounded-lg bg-sand-100 p-2.5 text-xs text-brand-700/80">
            La cuadratura entre socios se calculará en una próxima versión. Por ahora solo
            registramos quién pagó cada gasto.
          </p>
        </Card>
      </div>

      <Card>
        <SectionTitle>Documentos de respaldo</SectionTitle>
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-b border-sand-200 text-left text-xs uppercase tracking-wide text-brand-700/60">
                <th className="pb-2 font-medium">Tipo</th>
                <th className="pb-2 text-right font-medium">Cantidad</th>
                <th className="pb-2 text-right font-medium">Neto</th>
                <th className="pb-2 text-right font-medium">IVA</th>
                <th className="pb-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {summary.byDocumentType.map((row) => (
                <tr key={row.documentType} className="border-b border-sand-100 last:border-0">
                  <td className="py-2.5 font-medium text-brand-900">
                    {DOCUMENT_TYPE_LABELS[row.documentType] ?? row.documentType}
                  </td>
                  <td className="tabular py-2.5 text-right text-brand-700">{row.count}</td>
                  <td className="tabular py-2.5 text-right">{formatMoney(row.netAmount)}</td>
                  <td className="tabular py-2.5 text-right">{formatMoney(row.vatAmount)}</td>
                  <td className="tabular py-2.5 text-right font-semibold">
                    {formatMoney(row.totalAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-3">
        <MiniStat label="Pagado" value={formatMoney(summary.paidAmount)} />
        <MiniStat label="Por pagar" value={formatMoney(summary.pendingAmount)} />
        <MiniStat label="Presupuesto planificado" value={formatMoney(summary.budgetPlannedTotal)} />
      </div>
    </div>
  )
}

function HeadlineCard({
  label,
  value,
  detail,
  tone = 'neutral',
}: {
  label: string
  value: string
  detail: string
  tone?: 'neutral' | 'positive' | 'negative'
}) {
  const valueTone =
    tone === 'positive' ? 'text-positive' : tone === 'negative' ? 'text-negative' : 'text-brand-950'

  return (
    <Card>
      <p className="text-xs uppercase tracking-wide text-brand-700/60">{label}</p>
      <p className={`tabular mt-1 text-2xl font-semibold ${valueTone}`}>{value}</p>
      <p className="mt-1 text-xs text-brand-700/70">{detail}</p>
    </Card>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white px-4 py-3 ring-1 ring-sand-200">
      <p className="text-xs text-brand-700/60">{label}</p>
      <p className="tabular mt-0.5 font-semibold text-brand-950">{value}</p>
    </div>
  )
}

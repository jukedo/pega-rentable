import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  useCostCategories,
  useDeleteExpense,
  useExpenses,
  usePayerEntities,
  useUploadAttachment,
} from '../../hooks/queries'
import { attachmentUrl } from '../../api/client'
import { Badge, Button, Card, EmptyState, Loading, inputClass } from '../../components/ui'
import { PAYMENT_STATUS_LABELS, formatDate, formatMoney } from '../../lib/format'

/** The ledger: every purchase of the obra, filterable the way the summary slices it. */
export default function ExpenseListPage() {
  const { projectId } = useParams()
  const id = Number(projectId)

  const [categoryId, setCategoryId] = useState('')
  const [payerEntityId, setPayerEntityId] = useState('')
  const [documentType, setDocumentType] = useState('')
  const [paymentStatus, setPaymentStatus] = useState('')

  const { data: categories } = useCostCategories()
  const { data: payers } = usePayerEntities()
  const { data: expenses, isLoading } = useExpenses(id, {
    categoryId,
    payerEntityId,
    documentType,
    paymentStatus,
  })
  const deleteExpense = useDeleteExpense(id)
  const uploadAttachment = useUploadAttachment(id)

  return (
    <div className="space-y-4">
      <Card className="!p-3">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <select
            className={inputClass}
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
          >
            <option value="">Categoría</option>
            {categories?.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <select
            className={inputClass}
            value={payerEntityId}
            onChange={(event) => setPayerEntityId(event.target.value)}
          >
            <option value="">Pagador</option>
            {payers?.map((payer) => (
              <option key={payer.id} value={payer.id}>
                {payer.name}
              </option>
            ))}
          </select>
          <select
            className={inputClass}
            value={documentType}
            onChange={(event) => setDocumentType(event.target.value)}
          >
            <option value="">Documento</option>
            <option value="FACTURA">Factura</option>
            <option value="BOLETA">Boleta</option>
          </select>
          <select
            className={inputClass}
            value={paymentStatus}
            onChange={(event) => setPaymentStatus(event.target.value)}
          >
            <option value="">Estado</option>
            <option value="PAGADO">Pagado</option>
            <option value="POR_PAGAR">Por pagar</option>
          </select>
        </div>
      </Card>

      {isLoading ? (
        <Loading />
      ) : !expenses || expenses.length === 0 ? (
        <EmptyState
          title="Sin gastos registrados"
          description="Usa el botón + Gasto para registrar la primera compra de esta obra."
        />
      ) : (
        <ul className="space-y-2.5">
          {expenses.map((expense) => (
            <li key={expense.id}>
              <Card className="!p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-brand-950">
                      {expense.supplier || expense.description || 'Gasto'}
                    </p>
                    <p className="mt-0.5 truncate text-sm text-brand-700/70">
                      {expense.description || '—'}
                    </p>
                  </div>
                  <p className="tabular shrink-0 font-semibold text-brand-950">
                    {formatMoney(expense.totalAmount)}
                  </p>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <Badge tone="brand">{expense.costCategory?.name ?? '—'}</Badge>
                  <Badge>{expense.documentType === 'FACTURA' ? 'Factura' : 'Boleta'}</Badge>
                  <Badge>{expense.payerEntity?.name ?? '—'}</Badge>
                  <Badge tone={expense.paymentStatus === 'PAGADO' ? 'positive' : 'warning'}>
                    {PAYMENT_STATUS_LABELS[expense.paymentStatus]}
                  </Badge>
                  <span className="ml-auto text-xs text-brand-700/60">
                    {formatDate(expense.expenseDate)}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-sand-100 pt-2.5">
                  {expense.attachments.map((attachment) => (
                    <a
                      key={attachment.id}
                      href={attachmentUrl(attachment.id)}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-sand-100 px-2.5 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50"
                    >
                      Ver respaldo
                    </a>
                  ))}
                  <label className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50">
                    Adjuntar
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0]
                        if (file) {
                          uploadAttachment.mutate({
                            ownerType: 'expense',
                            ownerId: expense.id,
                            file,
                          })
                        }
                      }}
                    />
                  </label>
                  <Button
                    variant="danger"
                    className="!px-2.5 !py-1 !text-xs"
                    onClick={() => deleteExpense.mutate(expense.id)}
                  >
                    Eliminar
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Link to={`/proyectos/${id}/gastos/nuevo`} className="block sm:hidden">
        <Button className="w-full">Registrar gasto</Button>
      </Link>
    </div>
  )
}

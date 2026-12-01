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
import {
  Badge,
  Button,
  Card,
  EmptyState,
  IconMenu,
  Loading,
  MenuAction,
  MenuFileAction,
  inputClass,
} from '../../components/ui'
import { ExternalLinkIcon, PaperclipIcon, TrashIcon } from '../../components/icons'
import {
  DOCUMENT_TYPE_LABELS,
  PAYMENT_STATUS_LABELS,
  formatDate,
  formatMoney,
  paymentStatusTone,
} from '../../lib/format'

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
        <ul className="space-y-2">
          {expenses.map((expense) => {
            const title = expense.supplier || expense.description || 'Gasto'
            const subtitle =
              expense.supplier && expense.description && expense.description !== title
                ? expense.description
                : null

            return (
              <li key={expense.id}>
                <Card className="!p-3">
                  {/* Line 1: title (+ optional short detail) · amount · 3-dot menu */}
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 truncate font-medium text-brand-950">
                      {title}
                      {subtitle && (
                        <span className="font-normal text-brand-700/60"> · {subtitle}</span>
                      )}
                    </p>
                    <div className="flex shrink-0 items-center gap-2">
                      <p className="tabular font-semibold text-brand-950">
                        {formatMoney(expense.totalAmount)}
                      </p>
                      <IconMenu label={`Acciones de ${title}`}>
                        {expense.attachments.map((attachment, index) => (
                          <MenuAction
                            key={attachment.id}
                            icon={<ExternalLinkIcon />}
                            href={attachmentUrl(attachment.id)}
                          >
                            Ver respaldo{expense.attachments.length > 1 ? ` ${index + 1}` : ''}
                          </MenuAction>
                        ))}
                        <MenuFileAction
                          icon={<PaperclipIcon />}
                          accept="image/*,application/pdf"
                          onSelect={(file) =>
                            uploadAttachment.mutate({
                              ownerType: 'expense',
                              ownerId: expense.id,
                              file,
                            })
                          }
                        >
                          Adjuntar
                        </MenuFileAction>
                        <MenuAction
                          icon={<TrashIcon />}
                          danger
                          onClick={() => deleteExpense.mutate(expense.id)}
                        >
                          Eliminar
                        </MenuAction>
                      </IconMenu>
                    </div>
                  </div>

                  {/* Line 2: tags (status first, kept on one row via horizontal
                      scroll so long category/payer names never wrap into a 3rd
                      line) · date pinned right */}
                  <div className="mt-2 flex items-center gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
                      <Badge tone={paymentStatusTone(expense.paymentStatus)}>
                        {PAYMENT_STATUS_LABELS[expense.paymentStatus] ?? expense.paymentStatus}
                      </Badge>
                      <Badge>{DOCUMENT_TYPE_LABELS[expense.documentType] ?? expense.documentType}</Badge>
                      <Badge tone="brand">{expense.costCategory?.name ?? '—'}</Badge>
                      <Badge>{expense.payerEntity?.name ?? '—'}</Badge>
                    </div>
                    <span className="shrink-0 text-xs text-brand-700/60">
                      {formatDate(expense.expenseDate)}
                    </span>
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}

      <Link to={`/proyectos/${id}/gastos/nuevo`} className="block sm:hidden">
        <Button className="w-full">Registrar gasto</Button>
      </Link>
    </div>
  )
}

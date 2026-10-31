import { Link, useParams } from 'react-router-dom'
import {
  useDeleteRemuneration,
  useRemunerations,
  useUploadAttachment,
} from '../../hooks/queries'
import { attachmentUrl } from '../../api/client'
import { Badge, Button, Card, EmptyState, Loading, SectionTitle } from '../../components/ui'
import { PAYMENT_STATUS_LABELS, formatDate, formatMoney } from '../../lib/format'

/** Worker payments, listed apart from purchases on purpose. */
export default function RemunerationListPage() {
  const { projectId } = useParams()
  const id = Number(projectId)

  const { data: remunerations, isLoading } = useRemunerations(id)
  const deleteRemuneration = useDeleteRemuneration(id)
  const uploadAttachment = useUploadAttachment(id)

  return (
    <div className="space-y-4">
      <SectionTitle
        action={
          <Link to={`/proyectos/${id}/remuneraciones/nuevo`}>
            <Button>Nuevo pago</Button>
          </Link>
        }
      >
        Pagos a trabajadores
      </SectionTitle>

      {isLoading ? (
        <Loading />
      ) : !remunerations || remunerations.length === 0 ? (
        <EmptyState
          title="Sin pagos registrados"
          description="Acá quedan los pagos a los trabajadores, sin factura ni boleta de por medio."
        />
      ) : (
        <ul className="space-y-2.5">
          {remunerations.map((remuneration) => (
            <li key={remuneration.id}>
              <Card className="!p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-brand-950">
                      {remuneration.workerName}
                    </p>
                    <p className="mt-0.5 truncate text-sm text-brand-700/70">
                      {remuneration.description || '—'}
                    </p>
                  </div>
                  <p className="tabular shrink-0 font-semibold text-brand-950">
                    {formatMoney(remuneration.amount)}
                  </p>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <Badge tone="brand">Remuneración</Badge>
                  <Badge>{remuneration.payerEntity?.name ?? '—'}</Badge>
                  <Badge tone={remuneration.paymentStatus === 'PAGADO' ? 'positive' : 'warning'}>
                    {PAYMENT_STATUS_LABELS[remuneration.paymentStatus]}
                  </Badge>
                  <span className="ml-auto text-xs text-brand-700/60">
                    {formatDate(remuneration.paymentDate)}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-sand-100 pt-2.5">
                  {remuneration.attachments.map((attachment) => (
                    <a
                      key={attachment.id}
                      href={attachmentUrl(attachment.id)}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-sand-100 px-2.5 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50"
                    >
                      Ver comprobante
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
                            ownerType: 'remuneration',
                            ownerId: remuneration.id,
                            file,
                          })
                        }
                      }}
                    />
                  </label>
                  <Button
                    variant="danger"
                    className="!px-2.5 !py-1 !text-xs"
                    onClick={() => deleteRemuneration.mutate(remuneration.id)}
                  >
                    Eliminar
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

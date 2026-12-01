import { Link, useParams } from 'react-router-dom'
import {
  useDeleteRemuneration,
  useRemunerations,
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
  SectionTitle,
} from '../../components/ui'
import { ExternalLinkIcon, PaperclipIcon, TrashIcon } from '../../components/icons'
import { PAYMENT_STATUS_LABELS, formatDate, formatMoney, paymentStatusTone } from '../../lib/format'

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
        <ul className="space-y-2">
          {remunerations.map((remuneration) => {
            const title = remuneration.workerName
            const subtitle =
              remuneration.description && remuneration.description !== title
                ? remuneration.description
                : null

            return (
              <li key={remuneration.id}>
                <Card className="!p-3">
                  {/* Line 1: worker (+ optional short detail) · amount · 3-dot menu */}
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 truncate font-medium text-brand-950">
                      {title}
                      {subtitle && (
                        <span className="font-normal text-brand-700/60"> · {subtitle}</span>
                      )}
                    </p>
                    <div className="flex shrink-0 items-center gap-2">
                      <p className="tabular font-semibold text-brand-950">
                        {formatMoney(remuneration.amount)}
                      </p>
                      <IconMenu label={`Acciones de ${title}`}>
                        {remuneration.attachments.map((attachment, index) => (
                          <MenuAction
                            key={attachment.id}
                            icon={<ExternalLinkIcon />}
                            href={attachmentUrl(attachment.id)}
                          >
                            Ver comprobante
                            {remuneration.attachments.length > 1 ? ` ${index + 1}` : ''}
                          </MenuAction>
                        ))}
                        <MenuFileAction
                          icon={<PaperclipIcon />}
                          accept="image/*,application/pdf"
                          onSelect={(file) =>
                            uploadAttachment.mutate({
                              ownerType: 'remuneration',
                              ownerId: remuneration.id,
                              file,
                            })
                          }
                        >
                          Adjuntar
                        </MenuFileAction>
                        <MenuAction
                          icon={<TrashIcon />}
                          danger
                          onClick={() => deleteRemuneration.mutate(remuneration.id)}
                        >
                          Eliminar
                        </MenuAction>
                      </IconMenu>
                    </div>
                  </div>

                  {/* Line 2: tags on one scrollable row (status first) · date pinned right */}
                  <div className="mt-2 flex items-center gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
                      <Badge tone={paymentStatusTone(remuneration.paymentStatus)}>
                        {PAYMENT_STATUS_LABELS[remuneration.paymentStatus] ??
                          remuneration.paymentStatus}
                      </Badge>
                      <Badge tone="brand">Remuneración</Badge>
                      <Badge>{remuneration.payerEntity?.name ?? '—'}</Badge>
                    </div>
                    <span className="shrink-0 text-xs text-brand-700/60">
                      {formatDate(remuneration.paymentDate)}
                    </span>
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

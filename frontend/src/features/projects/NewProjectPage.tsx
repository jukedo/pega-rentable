import { type FormEvent, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCreateProject } from '../../hooks/queries'
import { Button, Card, ErrorNote, Field, SectionTitle, inputClass } from '../../components/ui'
import { VAT_RATE, formatMoney, toInputDate } from '../../lib/format'

/** Creating an obra: the contract value and the factoring discount drive all income. */
export default function NewProjectPage() {
  const navigate = useNavigate()
  const createProject = useCreateProject()

  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [clientName, setClientName] = useState('')
  const [contractNetAmount, setContractNetAmount] = useState('')
  const [factoringDiscount, setFactoringDiscount] = useState('')
  const [partnerCount, setPartnerCount] = useState('2')
  const [startDate, setStartDate] = useState(toInputDate())

  const net = Number(contractNetAmount) || 0
  const vat = Math.round(net * VAT_RATE)
  const recognizedIncome = net + vat - (Number(factoringDiscount) || 0)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const project = await createProject.mutateAsync({
      name,
      code,
      clientName,
      contractNetAmount: net,
      factoringDiscount: Number(factoringDiscount) || 0,
      partnerCount: Number(partnerCount) || 2,
      startDate,
    })
    navigate(`/proyectos/${project.id}`)
  }

  return (
    <div className="mx-auto max-w-xl">
      <SectionTitle>Nueva obra</SectionTitle>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Nombre de la obra" required>
            <input
              className={inputClass}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ej: Protecciones metálicas Muni Serena"
              required
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Código / centro de costo" hint="Para identificarla rápido">
              <input
                className={inputClass}
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder="MLS"
              />
            </Field>
            <Field label="Mandante">
              <input
                className={inputClass}
                value={clientName}
                onChange={(event) => setClientName(event.target.value)}
                placeholder="Municipalidad de La Serena"
              />
            </Field>
          </div>

          <Field label="Monto neto del contrato" required>
            <input
              className={inputClass}
              type="number"
              min="0"
              step="1"
              value={contractNetAmount}
              onChange={(event) => setContractNetAmount(event.target.value)}
              required
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Descuento factoring" hint="Déjalo en 0 si no aplica">
              <input
                className={inputClass}
                type="number"
                min="0"
                step="1"
                value={factoringDiscount}
                onChange={(event) => setFactoringDiscount(event.target.value)}
                placeholder="0"
              />
            </Field>
            <Field label="Cantidad de socios" hint="Para repartir la utilidad">
              <input
                className={inputClass}
                type="number"
                min="1"
                step="1"
                value={partnerCount}
                onChange={(event) => setPartnerCount(event.target.value)}
              />
            </Field>
          </div>

          <Field label="Fecha de inicio">
            <input
              className={inputClass}
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </Field>

          {net > 0 && (
            <div className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800">
              <p className="tabular">
                IVA (19%): <strong>{formatMoney(vat)}</strong>
              </p>
              <p className="tabular">
                Ingreso reconocido: <strong>{formatMoney(recognizedIncome)}</strong>
              </p>
            </div>
          )}

          {createProject.isError && <ErrorNote message={(createProject.error as Error).message} />}

          <div className="flex gap-2 pt-1">
            <Button type="submit" disabled={createProject.isPending} className="flex-1">
              {createProject.isPending ? 'Creando…' : 'Crear obra'}
            </Button>
            <Button variant="secondary" onClick={() => navigate('/')}>
              Cancelar
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

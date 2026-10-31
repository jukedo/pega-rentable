import { Link } from 'react-router-dom'
import { useCloseProject, useProjects } from '../../hooks/queries'
import { Badge, Button, Card, EmptyState, Loading, SectionTitle } from '../../components/ui'
import { formatMoney, formatPercent } from '../../lib/format'

/** Landing screen: one card per obra, each answering "is this making money?". */
export default function ProjectListPage() {
  const { data: projects, isLoading } = useProjects()
  const closeProject = useCloseProject()

  if (isLoading) return <Loading />

  const active = projects?.filter((project) => project.status === 'active') ?? []
  const closed = projects?.filter((project) => project.status === 'closed') ?? []

  return (
    <div>
      <SectionTitle
        action={
          <Link to="/proyectos/nuevo">
            <Button>Nueva obra</Button>
          </Link>
        }
      >
        Mis obras
      </SectionTitle>

      {active.length === 0 && closed.length === 0 ? (
        <EmptyState
          title="Todavía no tienes obras"
          description="Crea tu primera obra para empezar a registrar gastos y ver si es rentable."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {[...active, ...closed].map((project) => (
            <Card key={project.id}>
              <div className="flex items-start justify-between gap-2">
                <Link to={`/proyectos/${project.id}`} className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-brand-950">{project.name}</p>
                  <p className="mt-0.5 truncate text-sm text-brand-700/70">
                    {project.code} {project.clientName && `· ${project.clientName}`}
                  </p>
                </Link>
                {project.status === 'closed' && <Badge>Cerrada</Badge>}
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
                <div>
                  <dt className="text-xs text-brand-700/60">Ingreso reconocido</dt>
                  <dd className="tabular font-medium text-brand-950">
                    {formatMoney(project.recognizedIncome)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-brand-700/60">Gasto acumulado</dt>
                  <dd className="tabular font-medium text-brand-950">
                    {formatMoney(project.grossSpend)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-brand-700/60">Utilidad</dt>
                  <dd
                    className={`tabular font-semibold ${
                      project.grossMargin >= 0 ? 'text-positive' : 'text-negative'
                    }`}
                  >
                    {formatMoney(project.grossMargin)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-brand-700/60">Margen</dt>
                  <dd className="tabular font-medium text-brand-950">
                    {formatPercent(project.marginPercent)}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex items-center justify-between">
                <Link to={`/proyectos/${project.id}`}>
                  <Button variant="secondary">Ver obra</Button>
                </Link>
                {project.status === 'active' && (
                  <Button
                    variant="ghost"
                    disabled={closeProject.isPending}
                    onClick={() => closeProject.mutate(project.id)}
                  >
                    Cerrar obra
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

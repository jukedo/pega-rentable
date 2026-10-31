import { Link, NavLink, Outlet, useParams } from 'react-router-dom'
import { useProject, useProjectSummary, useProjects } from '../../hooks/queries'
import { Loading } from '../../components/ui'
import { formatCompactMoney } from '../../lib/format'

/**
 * Per-project shell: identifies the obra, offers a quick switcher, and keeps the
 * "registrar gasto" action permanently within thumb reach.
 */
export default function ProjectLayout() {
  const { projectId } = useParams()
  const id = Number(projectId)
  const { data: project, isLoading } = useProject(id)
  const { data: summary } = useProjectSummary(id)
  const { data: projects } = useProjects()

  if (isLoading) return <Loading />
  if (!project) return <Loading label="No encontramos ese proyecto." />

  const tabs = [
    { to: `/proyectos/${id}`, label: 'Resumen', end: true },
    { to: `/proyectos/${id}/gastos`, label: 'Gastos' },
    { to: `/proyectos/${id}/remuneraciones`, label: 'Remuneraciones' },
    { to: `/proyectos/${id}/presupuesto`, label: 'Presupuesto' },
  ]

  return (
    <div>
      <div className="mb-4">
        <Link to="/" className="text-sm font-medium text-brand-700 hover:underline">
          ← Todas las obras
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold text-brand-950 sm:text-2xl">
              {project.name}
            </h1>
            <p className="mt-0.5 text-sm text-brand-700/80">
              {project.code && <span className="font-medium">{project.code}</span>}
              {project.code && project.clientName && ' · '}
              {project.clientName}
            </p>
          </div>
          {summary && (
            <div className="rounded-xl bg-white px-3 py-2 text-right shadow-sm ring-1 ring-sand-200">
              <p className="text-[11px] uppercase tracking-wide text-brand-700/60">Utilidad</p>
              <p
                className={`tabular text-lg font-semibold ${
                  summary.grossMargin >= 0 ? 'text-positive' : 'text-negative'
                }`}
              >
                {formatCompactMoney(summary.grossMargin)}
              </p>
            </div>
          )}
        </div>

        {projects && projects.length > 1 && (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {projects.map((item) => (
              <Link
                key={item.id}
                to={`/proyectos/${item.id}`}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  item.id === id
                    ? 'bg-brand-600 text-white'
                    : 'bg-white text-brand-700 ring-1 ring-sand-200 hover:bg-brand-50'
                }`}
              >
                {item.code || item.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      <nav className="mb-5 flex gap-1 overflow-x-auto rounded-xl bg-white p-1 ring-1 ring-sand-200">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              `shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive ? 'bg-brand-600 text-white' : 'text-brand-800 hover:bg-brand-50'
              }`
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>

      <Outlet />

      {/* Expense capture is the product's core action, so it is always one tap away. */}
      <Link
        to={`/proyectos/${id}/gastos/nuevo`}
        className="fixed bottom-5 right-5 z-30 flex items-center gap-2 rounded-full bg-brand-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand-900/20 transition-transform hover:scale-105 active:scale-95"
      >
        <span className="text-lg leading-none">+</span>
        Gasto
      </Link>
    </div>
  )
}

import { Link, Outlet, useLocation } from 'react-router-dom'

/**
 * Application shell. The header stays minimal on purpose: the product has exactly one
 * job on a phone, and chrome competes with it.
 */
export default function AppLayout() {
  const location = useLocation()
  const isRoot = location.pathname === '/'

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-20 border-b border-brand-800/20 bg-brand-600 text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <Logo />
            <span className="text-lg font-semibold tracking-tight">Pega Rentable</span>
          </Link>
          <span className="rounded-full bg-brand-800/60 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wide">
            Prototipo v0
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-24 pt-5">
        <Outlet />
      </main>

      {isRoot && (
        <footer className="mx-auto max-w-5xl px-4 pb-8 text-center text-xs text-brand-700/60">
          Prototipo de validación. Los datos cargados provienen de la planilla real de la obra
          Proteccciones Metálicas Muni Serena.
        </footer>
      )}
    </div>
  )
}

function Logo() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="6" fill="white" fillOpacity="0.15" />
      <path
        d="M7 16.5V9.5a1 1 0 0 1 1-1h3.2a3 3 0 0 1 0 6H9"
        stroke="white"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path d="M14.5 16.5 17 11" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

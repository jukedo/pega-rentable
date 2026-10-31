import type { ReactNode } from 'react'

/** Shared presentational building blocks, kept small and mobile-first. */

export function Card({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={`rounded-2xl border border-sand-200 bg-white p-4 shadow-sm sm:p-5 ${className}`}
    >
      {children}
    </div>
  )
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-base font-semibold text-brand-900 sm:text-lg">{children}</h2>
      {action}
    </div>
  )
}

export function Button({
  children,
  variant = 'primary',
  type = 'button',
  onClick,
  disabled,
  className = '',
}: {
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  type?: 'button' | 'submit'
  onClick?: () => void
  disabled?: boolean
  className?: string
}) {
  const variants: Record<string, string> = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700 disabled:bg-brand-300',
    secondary: 'bg-brand-50 text-brand-800 hover:bg-brand-100 border border-brand-100',
    ghost: 'text-brand-700 hover:bg-brand-50',
    danger: 'text-negative hover:bg-red-50',
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  )
}

export function Field({
  label,
  hint,
  children,
  required,
}: {
  label: string
  hint?: string
  children: ReactNode
  required?: boolean
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-brand-900">
        {label}
        {required && <span className="ml-1 text-negative">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-brand-700/70">{hint}</span>}
    </label>
  )
}

export const inputClass =
  'w-full rounded-xl border border-sand-300 bg-white px-3 py-2.5 text-brand-950 outline-none transition-colors focus:border-brand-500 focus:ring-2 focus:ring-brand-100'

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode
  tone?: 'neutral' | 'positive' | 'warning' | 'brand'
}) {
  const tones: Record<string, string> = {
    neutral: 'bg-sand-100 text-brand-800',
    positive: 'bg-green-50 text-positive',
    warning: 'bg-amber-50 text-warning',
    brand: 'bg-brand-50 text-brand-700',
  }
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  )
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-sand-300 bg-white/60 p-8 text-center">
      <p className="font-medium text-brand-900">{title}</p>
      <p className="mt-1 text-sm text-brand-700/70">{description}</p>
    </div>
  )
}

export function Loading({ label = 'Cargando…' }: { label?: string }) {
  return <p className="py-8 text-center text-sm text-brand-700/70">{label}</p>
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-negative" role="alert">
      {message}
    </p>
  )
}

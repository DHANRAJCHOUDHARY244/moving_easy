import './admin-ops.css'

const ACTION_TONE = {
  create: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  update: 'bg-sky-100 text-sky-800 ring-sky-200',
  soft_delete: 'bg-amber-100 text-amber-900 ring-amber-200',
  restore: 'bg-teal-100 text-teal-800 ring-teal-200',
  hard_delete: 'bg-rose-100 text-rose-800 ring-rose-200',
  login: 'bg-cyan-100 text-cyan-800 ring-cyan-200',
  logout: 'bg-slate-100 text-slate-600 ring-slate-200',
  status_change: 'bg-violet-100 text-violet-800 ring-violet-200',
  password_reset: 'bg-orange-100 text-orange-900 ring-orange-200',
}

export function actionTone(action) {
  return ACTION_TONE[action] || 'bg-teal-50 text-teal-800 ring-teal-100'
}

export function AdminOpsShell({ children, className = '' }) {
  return <div className={`admin-ops-shell ${className}`}>{children}</div>
}

export function AdminOpsHero({
  eyebrow = 'Moving Easy',
  title,
  description,
  actions,
  live = false,
  stats,
}) {
  return (
    <header className="admin-ops-rise admin-ops-hero relative mb-8 overflow-hidden rounded-[1.75rem]">
      <div className="admin-ops-orb admin-ops-orb-a" />
      <div className="admin-ops-orb admin-ops-orb-b" />
      <div className="pointer-events-none absolute inset-0 admin-ops-grid" />
      <div className="pointer-events-none absolute inset-0 admin-ops-hero-shine" />
      <div className="relative px-5 py-6 sm:px-8 sm:py-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-teal-700">
                {eyebrow}
              </p>
              {live ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-teal-800 shadow-sm ring-1 ring-teal-200/80">
                  <span className="admin-ops-live-dot h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Live
                </span>
              ) : null}
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-800 sm:text-4xl">
              {title}
            </h1>
            {description ? (
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                {description}
              </p>
            ) : null}
          </div>
          {actions ? (
            <div className="flex flex-wrap gap-2">{actions}</div>
          ) : null}
        </div>
        {Array.isArray(stats) && stats.length ? (
          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((s, i) => (
              <div
                key={s.label}
                className={`admin-ops-rise admin-ops-rise-delay-${Math.min(i + 1, 4)} rounded-2xl border border-white/80 bg-white/75 px-4 py-3 shadow-sm backdrop-blur-sm`}
              >
                <p className="text-[11px] font-medium uppercase tracking-wide text-teal-700/80">
                  {s.label}
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums tracking-tight text-slate-800 sm:text-2xl">
                  {s.value}
                </p>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </header>
  )
}

export function AdminOpsPanel({
  title,
  subtitle,
  action,
  children,
  className = '',
}) {
  return (
    <section
      className={`overflow-hidden rounded-2xl border border-teal-100/80 bg-white/95 shadow-[0_12px_40px_-28px_rgba(13,148,136,0.35)] backdrop-blur ${className}`}
    >
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 border-b border-teal-50 px-4 py-3.5 sm:px-5">
          <div>
            {title ? (
              <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
            ) : null}
            {subtitle ? (
              <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
            ) : null}
          </div>
          {action}
        </div>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  )
}

export function AdminOpsPrimaryButton({
  children,
  className = '',
  as: Comp = 'button',
  ...props
}) {
  return (
    <Comp
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-teal-600/25 transition hover:bg-teal-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/60 ${className}`}
      {...props}
    >
      {children}
    </Comp>
  )
}

export function AdminOpsGhostButton({
  children,
  className = '',
  as: Comp = 'button',
  ...props
}) {
  return (
    <Comp
      className={`inline-flex items-center justify-center gap-2 rounded-full border border-teal-200 bg-white/90 px-4 py-2 text-sm font-medium text-teal-800 shadow-sm transition hover:border-teal-300 hover:bg-teal-50 ${className}`}
      {...props}
    >
      {children}
    </Comp>
  )
}

export function ActionBadge({ action }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${actionTone(action)}`}
    >
      {action}
    </span>
  )
}

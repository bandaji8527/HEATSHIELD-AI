export default function Card({
  title,
  subtitle,
  icon: Icon,
  action,
  className = '',
  children,
  padded = true,
}) {
  const hasHeader = Boolean(title || subtitle || Icon || action);

  return (
    <section
      className={`glass relative overflow-hidden bg-gradient-to-b from-white/[0.03] to-transparent transition-colors duration-200 hover:border-white/15 ${className}`}
    >
      {hasHeader && (
        <header
          className={`flex flex-wrap items-start justify-between gap-3 ${
            padded ? 'px-5 pt-5' : 'px-5 py-4 border-b border-white/5'
          }`}
        >
          {/* Keeps room for the title; the action wraps below it on narrow cards. */}
          <div className="flex min-w-[10rem] flex-1 items-center gap-3">
            {Icon && (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-teal-400/20 bg-teal-400/10 text-teal-300">
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0">
              {title && (
                <h3 className="truncate text-sm font-semibold tracking-tight text-slate-100">
                  {title}
                </h3>
              )}
              {subtitle && <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">{subtitle}</p>}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className={padded ? (hasHeader ? 'px-5 pb-5 pt-4' : 'p-5') : ''}>{children}</div>
    </section>
  );
}

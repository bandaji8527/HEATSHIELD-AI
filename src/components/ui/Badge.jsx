const TONES = {
  neutral: 'border-white/10 bg-white/5 text-slate-300',
  teal: 'border-teal-400/25 bg-teal-400/10 text-teal-300',
  cyan: 'border-cyan-400/25 bg-cyan-400/10 text-cyan-300',
  amber: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
  orange: 'border-orange-400/25 bg-orange-400/10 text-orange-300',
  coral: 'border-coral-400/25 bg-coral-400/10 text-coral-300',
  slate: 'border-slate-500/25 bg-slate-500/10 text-slate-400',
};

export default function Badge({ tone = 'neutral', icon: Icon, children, className = '', title }) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium leading-5 ${
        TONES[tone] || TONES.neutral
      } ${className}`}
    >
      {Icon && <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />}
      {children}
    </span>
  );
}

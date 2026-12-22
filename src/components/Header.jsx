import { Droplets, Flame, Info, ShieldHalf, SlidersHorizontal, Thermometer } from 'lucide-react';
import Badge from './ui/Badge.jsx';
import StatusDot from './ui/StatusDot.jsx';
import { RISK_META } from '../lib/heatEngine.js';
import { DATA_DISCLAIMER } from '../data/demo.js';

const fmt = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10) / 10 : '–');

export default function Header({ conditions, heatIndex, level, onEditConditions }) {
  const meta = RISK_META[level] || RISK_META.Low;
  const temp = conditions?.temp;
  const humidity = conditions?.humidity;

  return (
    <header className="sticky top-0 z-[1100] border-b border-white/10 bg-navy-950/75 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <span
            className="relative flex h-9 w-9 shrink-0 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-cyan-500 shadow-glow"
            aria-hidden="true"
          >
            <ShieldHalf className="h-5 w-5 text-navy-950 sm:h-6 sm:w-6" strokeWidth={2.25} />
            <Flame className="absolute bottom-1 right-1 h-3.5 w-3.5 text-navy-950" strokeWidth={2.5} />
          </span>
          <div className="min-w-0 leading-tight">
            <h1 className="truncate font-display text-base font-bold tracking-tight text-slate-50 sm:text-lg">
              HEATSHIELD{' '}
              <span className="bg-gradient-to-r from-teal-300 to-cyan-300 bg-clip-text text-transparent">
                AI
              </span>
            </h1>
            <p className="hidden truncate text-xs text-slate-400 sm:block">Heat-safe navigation</p>
          </div>
          <div className="ml-2 hidden items-center gap-1.5 lg:flex">
            <Badge tone="teal" title="UN Sustainable Development Goal 11: Sustainable Cities and Communities">
              SDG 11
            </Badge>
            <Badge tone="cyan" title="UN Sustainable Development Goal 13: Climate Action">
              SDG 13
            </Badge>
          </div>
        </div>

        {/* Right side */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <span
            title={DATA_DISCLAIMER}
            aria-label={DATA_DISCLAIMER}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-amber-400/60 bg-amber-400/5 px-2 py-0.5 text-[11px] font-medium leading-5 text-amber-300"
          >
            <Info className="hidden h-3 w-3 sm:block" aria-hidden="true" />
            <span className="hidden sm:inline">Demo data</span>
            <span className="sm:hidden">Demo</span>
          </span>

          <button
            type="button"
            onClick={onEditConditions}
            aria-label={`Current conditions: ${fmt(temp)} °C, ${fmt(humidity)}% humidity, heat index ${fmt(heatIndex)} °C, ${meta.label} risk. Adjust conditions.`}
            title="Click to adjust demo conditions"
            className="group flex items-center gap-3 rounded-xl border border-transparent px-0 py-1.5 text-xs text-slate-200 transition-colors sm:border-white/10 sm:bg-white/5 sm:px-3 sm:hover:border-teal-400/30 sm:hover:bg-white/10"
          >
            <span className="hidden items-center gap-1 sm:flex">
              <Thermometer className="h-3.5 w-3.5 text-coral-300" aria-hidden="true" />
              <span className="font-semibold tabular-nums">{fmt(temp)}°C</span>
            </span>
            <span className="hidden items-center gap-1 md:flex">
              <Droplets className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              <span className="font-semibold tabular-nums">{fmt(humidity)}%</span>
            </span>
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold"
              style={{ color: meta.color, borderColor: `${meta.color}55`, backgroundColor: `${meta.color}1a` }}
            >
              <StatusDot color={meta.color} pulse={level === 'Extreme' || level === 'High'} />
              {meta.label}
              <span className="hidden font-normal text-slate-400 tabular-nums lg:inline">HI {fmt(heatIndex)}°</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onEditConditions}
            aria-label="Adjust conditions"
            title="Adjust conditions"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 px-2.5 py-2 text-xs font-semibold text-navy-950 shadow-glow transition hover:brightness-110 sm:px-3"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Adjust conditions</span>
          </button>
        </div>
      </div>
    </header>
  );
}

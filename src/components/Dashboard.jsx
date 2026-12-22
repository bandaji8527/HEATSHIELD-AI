import {
  ChevronRight,
  Clock,
  Droplets,
  Flame,
  GlassWater,
  Route as RouteIcon,
  ShieldCheck,
  Sun,
  Thermometer,
  Trees,
} from 'lucide-react';
import Card from './ui/Card';
import Badge from './ui/Badge';
import StatusDot from './ui/StatusDot';
import RiskGauge from './RiskGauge';
import { RISK_META, scoreColor, scoreLabel } from '../lib/heatEngine';
import { STATUS_META } from '../lib/water';

const BREAKDOWN_ORDER = ['Available', 'Low', 'Unavailable', 'Unknown'];

function firstSentence(text) {
  if (!text) return '';
  const m = text.match(/^(.+?[.!?])(\s|$)/);
  return m ? m[1] : text;
}

const fmt1 = (v) => (Number.isFinite(v) ? v.toFixed(1) : '–');

function StatTile({ icon: Icon, label, tag, children, className = '', style }) {
  return (
    <section
      className={`glass relative overflow-hidden bg-gradient-to-b from-white/[0.03] to-transparent p-4 animate-slide-up transition-colors duration-200 hover:border-white/15 ${className}`}
      style={style}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2 text-xs font-medium text-slate-400">
          {Icon && <Icon className="hidden h-4 w-4 shrink-0 text-teal-300 sm:block" aria-hidden="true" />}
          <span className="truncate">{label}</span>
        </span>
        {tag && (
          <Badge tone="slate" className="!px-1.5 !text-[10px]">
            {tag}
          </Badge>
        )}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function countStations(stations, derived) {
  const counts = { Available: 0, Low: 0, Unavailable: 0, Unknown: 0 };
  let available = 0;
  for (const s of stations || []) {
    const d = derived?.[s.id];
    const status = d && STATUS_META[d.status] ? d.status : 'Unknown';
    counts[status] += 1;
    if (status === 'Available' && !d?.stale) available += 1;
  }
  return { counts, available, total: (stations || []).length };
}

export default function Dashboard({
  conditions,
  heatIndex,
  level,
  ranking,
  stations,
  derived,
  selectedRouteId,
  onSelectRoute,
  onOpenPanel,
}) {
  const risk = RISK_META[level] || RISK_META.Low;
  const scored = ranking?.scored || [];
  const recommended = ranking?.recommended || null;
  const recEntry = recommended ? scored.find((s) => s.route.id === recommended.id) : null;
  const recScore = recEntry?.score || null;
  const water = countStations(stations, derived);

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {/* 1. Temperature */}
      <StatTile icon={Thermometer} label="Temperature" tag="Demo" style={{ animationDelay: '0ms' }}>
        <p className="font-display text-2xl font-semibold tracking-tight text-slate-50">
          {fmt1(conditions?.temp)}
          <span className="ml-1 text-sm font-normal text-slate-400">°C</span>
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500">Air temperature</p>
      </StatTile>

      {/* 2. Humidity */}
      <StatTile icon={Droplets} label="Humidity" tag="Demo" style={{ animationDelay: '50ms' }}>
        <p className="font-display text-2xl font-semibold tracking-tight text-slate-50">
          {Number.isFinite(conditions?.humidity) ? Math.round(conditions.humidity) : '–'}
          <span className="ml-1 text-sm font-normal text-slate-400">%</span>
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500">Relative humidity</p>
      </StatTile>

      {/* 3. Heat index + risk gauge */}
      <StatTile icon={Flame} label="Heat index" tag="Heuristic" style={{ animationDelay: '100ms' }}>
        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="font-display text-2xl font-semibold tracking-tight text-slate-50">
              {fmt1(heatIndex)}
              <span className="ml-1 text-sm font-normal text-slate-400">°C</span>
            </p>
            <p
              className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold"
              style={{ color: risk.color }}
            >
              <StatusDot color={risk.color} pulse={level === 'High' || level === 'Extreme'} />
              {risk.label} risk
            </p>
          </div>
          <RiskGauge value={heatIndex} level={level} size={56} />
        </div>
      </StatTile>

      {/* 4. Water stations */}
      <button
        type="button"
        onClick={() => onOpenPanel?.('water')}
        className="glass group relative overflow-hidden bg-gradient-to-b from-white/[0.03] to-transparent p-4 text-left animate-slide-up transition-colors duration-200 hover:border-teal-400/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/60"
        style={{ animationDelay: '150ms' }}
        aria-label={`Water stations: ${water.available} of ${water.total} available. Open Water Guardian.`}
      >
        <span className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-2 text-xs font-medium text-slate-400">
            <GlassWater className="h-4 w-4 shrink-0 text-teal-300" aria-hidden="true" />
            <span className="truncate">Water stations</span>
          </span>
          <ChevronRight
            className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-300"
            aria-hidden="true"
          />
        </span>
        <span className="mt-3 block font-display text-2xl font-semibold tracking-tight text-slate-50">
          {water.available}
          <span className="ml-1 text-sm font-normal text-slate-400">of {water.total} available</span>
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
          {BREAKDOWN_ORDER.map((s) => (
            <span
              key={s}
              className="inline-flex items-center gap-1 text-[11px] text-slate-400"
              title={`${STATUS_META[s].label}: ${water.counts[s]}`}
            >
              <StatusDot color={STATUS_META[s].color} />
              {water.counts[s]}
            </span>
          ))}
        </span>
      </button>

      {/* 5. Travel safety summary */}
      <Card
        title="Travel safety"
        subtitle="Heuristic estimate, not a medical assessment"
        icon={ShieldCheck}
        className="col-span-2 animate-slide-up"
        action={
          <button
            type="button"
            onClick={() => onOpenPanel?.('routes')}
            className="inline-flex items-center gap-1 rounded-lg border border-teal-400/25 bg-teal-400/10 px-2.5 py-1.5 text-xs font-medium text-teal-300 transition-colors hover:bg-teal-400/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/60"
          >
            Compare routes
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        }
      >
        {recommended && recScore ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-slate-500">Recommended</p>
                <p className="truncate font-display text-lg font-semibold text-slate-50">
                  {recommended.name}
                </p>
              </div>
              <div className="text-right">
                <p
                  className="font-display text-2xl font-semibold leading-none"
                  style={{ color: scoreColor(recScore.total) }}
                >
                  {fmt1(recScore.total)}
                  <span className="ml-0.5 text-xs font-normal text-slate-500">/100</span>
                </p>
                <p className="mt-1 text-[11px]" style={{ color: scoreColor(recScore.total) }}>
                  {scoreLabel(recScore.total)}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="amber" icon={Sun}>
                {fmt1(recScore.exposureMin)} min in sun
              </Badge>
              <Badge tone="teal" icon={Trees}>
                {recommended.shadePct}% shade
              </Badge>
            </div>
            <p className="line-clamp-2 text-xs leading-relaxed text-slate-400">
              {firstSentence(ranking?.explanation)}
            </p>
          </div>
        ) : (
          <p className="text-sm text-slate-400">
            {firstSentence(ranking?.explanation) || 'No route could be scored with the current data.'}
          </p>
        )}
      </Card>

      {/* 6. Route overview */}
      <Card
        title="Route overview"
        subtitle="Score 0–100, lower is cooler"
        icon={RouteIcon}
        className="col-span-2 animate-slide-up"
      >
        {scored.length === 0 ? (
          <p className="text-sm text-slate-400">No demo routes available.</p>
        ) : (
          <ul className="space-y-2" role="listbox" aria-label="Demo routes">
            {scored.map(({ route, valid, score }) => {
              const selected = route.id === selectedRouteId;
              const isRec = recommended && route.id === recommended.id;
              const color = valid && score ? scoreColor(score.total) : '#64748b';
              return (
                <li key={route.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => onSelectRoute?.(route.id)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/60 ${
                      selected
                        ? 'border-teal-400/40 bg-teal-400/10 shadow-glow'
                        : 'border-white/5 bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]'
                    }`}
                  >
                    <span
                      className="h-8 w-1 shrink-0 rounded-full"
                      style={{ backgroundColor: color }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-slate-100">
                          {route.name || 'Unnamed route'}
                        </span>
                        {isRec && (
                          <Badge tone="teal" className="!px-1.5 !text-[10px]">
                            Recommended
                          </Badge>
                        )}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[11px] text-slate-400">
                        <span>{Number.isFinite(route.distanceKm) ? `${route.distanceKm} km` : '– km'}</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {Number.isFinite(route.durationMin) ? `${route.durationMin} min` : '– min'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Trees className="h-3 w-3" aria-hidden="true" />
                          {Number.isFinite(route.shadePct) ? `${route.shadePct}% shade` : '– shade'}
                        </span>
                      </span>
                    </span>
                    {valid && score ? (
                      <span className="shrink-0 text-right">
                        <span className="block font-display text-lg font-semibold leading-none" style={{ color }}>
                          {fmt1(score.total)}
                        </span>
                        <span className="text-[10px] text-slate-500">score</span>
                      </span>
                    ) : (
                      <Badge tone="slate">Unscorable</Badge>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}

import {
  AlertOctagon,
  AlertTriangle,
  CalendarClock,
  Clock,
  Droplets,
  Flame,
  Info,
  LocateFixed,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Shirt,
  Sparkles,
  Sunrise,
  Thermometer,
  Trees,
  Users,
  Coffee,
  Activity,
} from 'lucide-react';
import Badge from './ui/Badge.jsx';
import { RISK_LEVELS, RISK_META, riskFactors, riskLevel, scoreColor } from '../lib/heatEngine.js';
import { formatRelative, nearestAvailableStation } from '../lib/water.js';

const fmt1 = (v) => (typeof v === 'number' && Number.isFinite(v) ? v.toFixed(1) : '—');
const fmtNum = (v, suffix = '') =>
  typeof v === 'number' && Number.isFinite(v) ? `${v}${suffix}` : '—';

// Visual styling per risk level. Class strings are written out in full so
// Tailwind can detect them.
const LEVEL_STYLE = {
  Low: {
    icon: ShieldCheck,
    banner: 'border-teal-400/30 bg-gradient-to-br from-teal-500/20 via-teal-500/5 to-transparent',
    bar: 'bg-teal-400',
    iconWrap: 'border-teal-400/30 bg-teal-400/15 text-teal-300',
    text: 'text-teal-300',
    row: 'border-teal-400/40 bg-teal-400/10 text-teal-200',
    pulse: false,
  },
  Moderate: {
    icon: Info,
    banner: 'border-amber-400/30 bg-gradient-to-br from-amber-500/20 via-amber-500/5 to-transparent',
    bar: 'bg-amber-400',
    iconWrap: 'border-amber-400/30 bg-amber-400/15 text-amber-300',
    text: 'text-amber-300',
    row: 'border-amber-400/40 bg-amber-400/10 text-amber-200',
    pulse: false,
  },
  High: {
    icon: AlertTriangle,
    banner:
      'border-orange-400/40 bg-gradient-to-br from-orange-500/25 via-orange-500/10 to-transparent shadow-glow-amber',
    bar: 'bg-orange-400',
    iconWrap: 'border-orange-400/40 bg-orange-400/20 text-orange-300',
    text: 'text-orange-300',
    row: 'border-orange-400/40 bg-orange-400/10 text-orange-200',
    pulse: false,
  },
  Extreme: {
    icon: AlertOctagon,
    banner:
      'border-coral-400/50 bg-gradient-to-br from-coral-500/30 via-coral-500/10 to-transparent shadow-[0_0_28px_rgba(249,87,63,0.3)]',
    bar: 'bg-coral-400',
    iconWrap: 'border-coral-400/50 bg-coral-400/20 text-coral-300',
    text: 'text-coral-300',
    row: 'border-coral-400/50 bg-coral-400/10 text-coral-300',
    pulse: true,
  },
};

const TITLES = {
  Low: 'Low heat-risk conditions',
  Moderate: 'Moderate heat-risk conditions',
  High: 'High heat-risk conditions',
  Extreme: 'Extreme heat-risk conditions',
};

const BANDS = [
  { level: 'Low', range: '< 27 °C' },
  { level: 'Moderate', range: '27 – 32 °C' },
  { level: 'High', range: '32 – 41 °C' },
  { level: 'Extreme', range: '≥ 41 °C' },
];

// General precautionary guidance only. No medical claims.
const RECOMMENDATIONS = {
  Low: [
    { icon: Activity, text: 'Normal outdoor activity is fine for most people.' },
    { icon: Droplets, text: 'Carry water and drink regularly.' },
  ],
  Moderate: [
    { icon: Droplets, text: 'Carry water and sip it often.' },
    { icon: Trees, text: 'Prefer shaded paths where you can.' },
    { icon: Coffee, text: 'Take short breaks out of direct sun on longer walks.' },
  ],
  High: [
    { icon: Clock, text: 'Avoid walking in the midday heat (12–4 pm) when possible.' },
    { icon: Droplets, text: 'Refill water at stations along your way.' },
    { icon: Trees, text: 'Choose the more shaded route, even if it is a bit longer.' },
    { icon: Shirt, text: 'Wear light, loose clothing and cover your head.' },
  ],
  Extreme: [
    { icon: CalendarClock, text: 'Postpone non-essential walks.' },
    { icon: Sunrise, text: 'If you must go out, travel in the early morning or evening.' },
    { icon: Droplets, text: 'Refill water at every station you pass.' },
    { icon: Users, text: 'Check on others who may be more vulnerable to heat.' },
  ],
};

function SeverityBanner({ level, heatIndex, temp }) {
  const style = LEVEL_STYLE[level];
  const Icon = style.icon;
  return (
    <div
      role="alert"
      aria-live="polite"
      className={`relative overflow-hidden rounded-2xl border p-4 ${style.banner} ${
        style.pulse ? 'animate-pulse-soft' : ''
      }`}
    >
      <div className={`absolute inset-y-0 left-0 w-1 ${style.bar}`} aria-hidden="true" />
      <div className="flex items-start gap-3">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${style.iconWrap}`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className={`text-[11px] font-medium uppercase tracking-wide ${style.text}`}>
            Heat alert · {RISK_META[level].label}
          </p>
          <h3 className="mt-0.5 text-base font-semibold leading-snug text-slate-50">{TITLES[level]}</h3>
        </div>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-white/10 bg-navy-900/40 px-3 py-2">
          <dt className="flex items-center gap-1 text-[10px] uppercase tracking-wide text-slate-400">
            <Flame className="h-3 w-3" aria-hidden="true" />
            Heat index
          </dt>
          <dd className={`mt-0.5 text-xl font-bold tabular-nums ${style.text}`}>{fmt1(heatIndex)} °C</dd>
        </div>
        <div className="rounded-lg border border-white/10 bg-navy-900/40 px-3 py-2">
          <dt className="flex items-center gap-1 text-[10px] uppercase tracking-wide text-slate-400">
            <Thermometer className="h-3 w-3" aria-hidden="true" />
            Air temperature
          </dt>
          <dd className="mt-0.5 text-xl font-bold tabular-nums text-slate-100">{fmtNum(temp, ' °C')}</dd>
        </div>
      </dl>
      <p className="mt-3 text-xs leading-relaxed text-slate-200">{RISK_META[level].summary}</p>
    </div>
  );
}

function WhyThisLevel({ conditions, level }) {
  const factors = riskFactors(conditions);
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
        <Info className="h-4 w-4 text-teal-300" aria-hidden="true" />
        Why this risk level
      </h3>
      <p className="mt-1 text-[11px] text-slate-400">
        Demo inputs: {fmtNum(conditions?.temp, ' °C')} air temperature,{' '}
        {fmtNum(conditions?.humidity, '%')} humidity.
      </p>
      {factors.length > 0 ? (
        <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-300">
          {factors.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-xs text-slate-400">Enter valid conditions to see contributing factors.</p>
      )}
      <table className="mt-3 w-full border-separate border-spacing-y-1 text-xs">
        <caption className="sr-only">Heat index risk bands</caption>
        <thead>
          <tr className="text-left text-[10px] uppercase tracking-wide text-slate-500">
            <th scope="col" className="px-2 font-medium">
              Risk level
            </th>
            <th scope="col" className="px-2 text-right font-medium">
              Heat index
            </th>
          </tr>
        </thead>
        <tbody>
          {BANDS.map((b) => {
            const current = b.level === level;
            const cls = current ? LEVEL_STYLE[b.level].row : 'border-transparent text-slate-400';
            return (
              <tr key={b.level} aria-current={current ? 'true' : undefined}>
                <td className={`rounded-l-lg border-y border-l px-2 py-1.5 ${cls}`}>
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ background: RISK_META[b.level].color }}
                      aria-hidden="true"
                    />
                    <span className={current ? 'font-semibold' : ''}>{b.level}</span>
                    {current && <span className="sr-only">(current)</span>}
                  </span>
                </td>
                <td
                  className={`rounded-r-lg border-y border-r px-2 py-1.5 text-right tabular-nums ${cls} ${
                    current ? 'font-semibold' : ''
                  }`}
                >
                  {b.range}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Recommendations({ level }) {
  const style = LEVEL_STYLE[level];
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
        <ShieldAlert className={`h-4 w-4 ${style.text}`} aria-hidden="true" />
        Precautions
      </h3>
      <ul className="mt-2 space-y-2">
        {RECOMMENDATIONS[level].map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-start gap-2 text-xs leading-relaxed text-slate-300">
            <span
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${style.iconWrap}`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="pt-0.5">{text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const btnCls =
  'inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:border-teal-400/40 hover:text-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/50';

function SaferPlan({ ranking, stations, reports, now, onSelectRoute, onFocusStation }) {
  const recommended = ranking?.recommended || null;
  const recItem = recommended ? (ranking.scored || []).find((s) => s.route === recommended) : null;
  const nearest = recommended
    ? nearestAvailableStation(stations, recommended.path || [], reports, now)
    : null;
  const distanceM = nearest ? Math.round(nearest.distanceKm * 1000) : null;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-teal-400/30 bg-gradient-to-br from-teal-500/20 via-cyan-500/10 to-transparent p-4">
      <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-teal-300 to-cyan-400" aria-hidden="true" />
      <p className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-teal-300">
        <Sparkles className="h-3 w-3" aria-hidden="true" />
        Safer plan
      </p>

      {recItem ? (
        <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-navy-900/40 p-3">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wide text-slate-400">Lowest-scoring route</p>
            <p className="truncate text-sm font-semibold text-slate-100">
              {recItem.route.name || 'Unnamed route'}
            </p>
            <p className="text-[11px] tabular-nums" style={{ color: scoreColor(recItem.score.total) }}>
              Score {fmt1(recItem.score.total)} / 100 · {fmtNum(recItem.route.shadePct, '% shade')}
            </p>
          </div>
          <button
            type="button"
            className={btnCls}
            onClick={() => onSelectRoute?.(recItem.route.id)}
            aria-label={`View ${recItem.route.name || 'recommended route'} on the map`}
          >
            <MapPin className="h-3 w-3" aria-hidden="true" />
            View route
          </button>
        </div>
      ) : (
        <p className="mt-2 flex gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          No route could be scored, so no route is recommended. Limit time outdoors.
        </p>
      )}

      {recItem &&
        (nearest ? (
          <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-navy-900/40 p-3">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wide text-slate-400">
                Nearest available water
              </p>
              <p className="truncate text-sm font-semibold text-slate-100">
                {nearest.station.name || 'Water station'}
              </p>
              <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-slate-400">
                <Badge tone="teal" icon={Droplets}>
                  Available
                </Badge>
                <span className="tabular-nums">{distanceM} m from route</span>
                <span aria-hidden="true">·</span>
                <span>reported {formatRelative(nearest.derived.lastReportedAt, now)}</span>
              </p>
            </div>
            <button
              type="button"
              className={btnCls}
              onClick={() => onFocusStation?.(nearest.station.id)}
              aria-label={`Locate ${nearest.station.name || 'water station'} on the map`}
            >
              <LocateFixed className="h-3 w-3" aria-hidden="true" />
              Locate
            </button>
          </div>
        ) : (
          <p className="mt-2 flex gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
            <Droplets className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            No verified available station along this route – carry water.
          </p>
        ))}
    </div>
  );
}

export default function AlertPanel({
  conditions,
  heatIndex,
  level,
  ranking,
  stations,
  reports,
  now,
  onSelectRoute,
  onFocusStation,
}) {
  const lvl = RISK_LEVELS.includes(level)
    ? level
    : Number.isFinite(heatIndex)
      ? riskLevel(heatIndex)
      : 'Low';
  const highRisk = lvl === 'High' || lvl === 'Extreme';

  return (
    <section aria-labelledby="alert-panel-title" className="flex w-full flex-col gap-4">
      <header className="flex items-center justify-between gap-2">
        <h2 id="alert-panel-title" className="flex items-center gap-2 text-base font-semibold text-slate-100">
          <ShieldAlert className="h-4 w-4 text-teal-300" aria-hidden="true" />
          Heat alerts
        </h2>
        <Badge tone={RISK_META[lvl].tone}>{RISK_META[lvl].label} risk</Badge>
      </header>

      <SeverityBanner level={lvl} heatIndex={heatIndex} temp={conditions?.temp} />

      {highRisk && (
        <SaferPlan
          ranking={ranking}
          stations={stations}
          reports={reports}
          now={now}
          onSelectRoute={onSelectRoute}
          onFocusStation={onFocusStation}
        />
      )}

      <Recommendations level={lvl} />

      <WhyThisLevel conditions={conditions} level={lvl} />

      <p className="flex gap-2 rounded-xl border border-white/5 bg-white/[0.02] p-3 text-[11px] leading-relaxed text-slate-400">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
        <span>
          General information only, not medical advice. If you or someone else feels unwell in the
          heat, seek help from local emergency services.
        </span>
      </p>
    </section>
  );
}

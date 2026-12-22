import { useId, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  Clock,
  Info,
  MapPin,
  Route as RouteIcon,
  Ruler,
  Sparkles,
  Sun,
  Trees,
} from 'lucide-react';
import Badge from './ui/Badge.jsx';
import { FACTOR_META, scoreColor, scoreLabel } from '../lib/heatEngine.js';

const FACTOR_KEYS = ['heat', 'sun', 'duration', 'distance'];
const fmt1 = (v) => (typeof v === 'number' && Number.isFinite(v) ? v.toFixed(1) : '—');
const fmtNum = (v, suffix = '') =>
  typeof v === 'number' && Number.isFinite(v) ? `${v}${suffix}` : '—';

function ScoreRing({ total, size = 56 }) {
  const stroke = 5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, total)) / 100;
  const color = scoreColor(total);
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Heat exposure score ${fmt1(total)} out of 100, ${scoreLabel(total)}`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          className="transition-[stroke-dasharray] duration-500"
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center text-sm font-semibold tabular-nums"
        style={{ color }}
        aria-hidden="true"
      >
        {Math.round(total)}
      </span>
    </div>
  );
}

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="min-w-0 rounded-lg border border-white/5 bg-white/[0.03] px-2 py-1.5">
      <dt className="flex items-center gap-1 text-[10px] uppercase tracking-wide text-slate-400">
        <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span className="truncate">{label}</span>
      </dt>
      <dd className="mt-0.5 text-xs font-semibold tabular-nums text-slate-100">{value}</dd>
    </div>
  );
}

function FactorBreakdown({ breakdown }) {
  return (
    <ul className="space-y-2" aria-label="Score breakdown by factor">
      {FACTOR_KEYS.map((key) => {
        const meta = FACTOR_META[key];
        const points = breakdown[key];
        const pct = Math.min(100, Math.max(0, (points / meta.max) * 100));
        return (
          <li key={key}>
            <div className="flex items-baseline justify-between gap-2 text-[11px]">
              <span className="text-slate-300" title={meta.description}>
                {meta.label}
              </span>
              <span className="tabular-nums text-slate-400">
                <span className="font-semibold text-slate-200">{fmt1(points)}</span> / {meta.max} pts
              </span>
            </div>
            <div
              className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/5"
              role="meter"
              aria-label={`${meta.label} points`}
              aria-valuemin={0}
              aria-valuemax={meta.max}
              aria-valuenow={points}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-teal-400 to-cyan-400 transition-[width] duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function RouteCard({ item, isRecommended, isSelected, onSelect }) {
  const { route, valid, score } = item;
  const name = route?.name || 'Unnamed route';
  const select = () => onSelect?.(route?.id);

  const onKeyDown = (e) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      select();
    }
  };

  const ring = isSelected
    ? valid
      ? 'border-teal-400/60 ring-2 ring-teal-400/40'
      : 'border-coral-400/60 ring-2 ring-coral-400/40'
    : 'border-white/10 hover:border-white/20';

  return (
    <li>
      <div
        role="button"
        tabIndex={0}
        aria-pressed={isSelected}
        aria-label={`${name}${valid ? `, score ${fmt1(score.total)}` : ', unscorable'}${isRecommended ? ', recommended' : ''}`}
        onClick={select}
        onKeyDown={onKeyDown}
        className={`cursor-pointer rounded-2xl border bg-navy-800/60 p-4 transition-all duration-200 ${ring} ${
          isSelected ? 'bg-navy-800/90' : ''
        }`}
      >
        <div className="flex items-start gap-3">
          {valid ? (
            <ScoreRing total={score.total} />
          ) : (
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-coral-400/30 bg-coral-400/10 text-coral-300">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h4 className="truncate text-sm font-semibold text-slate-100">{name}</h4>
              {isRecommended && (
                <Badge tone="teal" icon={Sparkles}>
                  Recommended
                </Badge>
              )}
            </div>
            {route?.tagline && <p className="mt-0.5 text-xs text-slate-400">{route.tagline}</p>}
            {valid ? (
              <p className="mt-1 text-[11px] font-medium" style={{ color: scoreColor(score.total) }}>
                {fmt1(score.total)} · {scoreLabel(score.total)}
              </p>
            ) : (
              <p className="mt-1 text-[11px] font-medium text-coral-300">
                Unscorable – missing or invalid data
              </p>
            )}
          </div>
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-2">
          <Stat icon={Ruler} label="Distance" value={fmtNum(route?.distanceKm, ' km')} />
          <Stat icon={Clock} label="Duration" value={fmtNum(route?.durationMin, ' min')} />
          <Stat icon={Trees} label="Shade" value={fmtNum(route?.shadePct, '%')} />
          <Stat icon={Sun} label="Sun-exposed" value={valid ? `${fmt1(score.exposureMin)} min` : '—'} />
        </dl>

        {Array.isArray(route?.features) && route.features.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1" aria-label="Route features">
            {route.features.map((f) => (
              <li key={f}>
                <Badge tone="neutral">{f}</Badge>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3 border-t border-white/5 pt-3">
          {valid ? (
            <FactorBreakdown breakdown={score.breakdown} />
          ) : (
            <p className="rounded-lg border border-coral-400/20 bg-coral-400/5 px-3 py-2 text-[11px] text-coral-300">
              This route is excluded from the recommendation because its distance, duration or shade
              value is missing or not a valid number.
            </p>
          )}
        </div>

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              select();
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:border-teal-400/40 hover:text-teal-300"
          >
            <MapPin className="h-3 w-3" aria-hidden="true" />
            Show on map
          </button>
        </div>
      </div>
    </li>
  );
}

function HowScoreWorks({ conditions, heatIndex }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.02]">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 rounded-2xl px-4 py-3 text-left text-sm font-medium text-slate-200 hover:text-teal-300"
      >
        <span className="flex items-center gap-2">
          <Info className="h-4 w-4 text-teal-300" aria-hidden="true" />
          How the score works
        </span>
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div id={panelId} className="space-y-3 px-4 pb-4 text-xs leading-relaxed text-slate-300">
          <p>
            Each route gets a heuristic heat exposure score from <strong>0</strong> (lowest exposure)
            to <strong>100</strong> (highest exposure). It is the sum of four factors. Lower is better.
          </p>
          <div>
            <p className="font-medium text-slate-200">Inputs</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              <li>
                Heat index {fmt1(heatIndex)} °C, calculated from demo temperature{' '}
                {fmtNum(conditions?.temp, ' °C')} and humidity {fmtNum(conditions?.humidity, '%')}.
              </li>
              <li>Estimated shade coverage of the route (%).</li>
              <li>Walking duration (min) and distance (km).</li>
            </ul>
          </div>
          <div>
            <p className="font-medium text-slate-200">Factors and maximum points</p>
            <ul className="mt-1 space-y-1">
              {FACTOR_KEYS.map((key) => (
                <li key={key} className="flex gap-2">
                  <span className="w-24 shrink-0 font-medium text-slate-200">
                    {FACTOR_META[key].label} ({FACTOR_META[key].max})
                  </span>
                  <span className="text-slate-400">{FACTOR_META[key].description}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-slate-400">
            Sun-exposed minutes = duration × (1 − shade % / 100). The route with the lowest total is
            recommended; ties go to the shorter walk. Routes with missing or invalid data are not
            scored.
          </p>
        </div>
      )}
    </div>
  );
}

export default function RoutePanel({ ranking, conditions, heatIndex, selectedRouteId, onSelectRoute }) {
  const scored = ranking?.scored || [];
  const recommended = ranking?.recommended || null;
  const recItem = recommended ? scored.find((s) => s.route === recommended) : null;

  return (
    <section aria-labelledby="route-panel-title" className="flex w-full flex-col gap-4">
      <header className="flex items-center justify-between gap-2">
        <h2 id="route-panel-title" className="flex items-center gap-2 text-base font-semibold text-slate-100">
          <RouteIcon className="h-4 w-4 text-teal-300" aria-hidden="true" />
          Route comparison
        </h2>
        <Badge tone="amber">Heuristic estimate</Badge>
      </header>

      {recItem ? (
        <div className="relative overflow-hidden rounded-2xl border border-teal-400/30 bg-gradient-to-br from-teal-500/20 via-cyan-500/10 to-transparent p-4">
          <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-teal-300 to-cyan-400" aria-hidden="true" />
          <p className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-teal-300">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Recommended route
          </p>
          <div className="mt-1 flex items-end justify-between gap-3">
            <h3 className="text-lg font-semibold text-slate-50">{recItem.route.name || 'Unnamed route'}</h3>
            <div className="text-right">
              <span
                className="text-3xl font-bold tabular-nums leading-none"
                style={{ color: scoreColor(recItem.score.total) }}
              >
                {fmt1(recItem.score.total)}
              </span>
              <span className="text-xs text-slate-400"> / 100</span>
              <p className="text-[11px] font-medium" style={{ color: scoreColor(recItem.score.total) }}>
                {scoreLabel(recItem.score.total)}
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-200">{ranking.explanation}</p>
        </div>
      ) : (
        <div
          role="status"
          className="flex gap-2 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-xs leading-relaxed text-amber-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{ranking?.explanation || 'No route could be scored with the current data.'}</p>
        </div>
      )}

      <ul className="flex flex-col gap-3" aria-label="Routes">
        {scored.map((item, i) => (
          <RouteCard
            key={item.route?.id ?? `route-${i}`}
            item={item}
            isRecommended={Boolean(recommended) && item.route === recommended}
            isSelected={item.route?.id === selectedRouteId}
            onSelect={onSelectRoute}
          />
        ))}
      </ul>

      <HowScoreWorks conditions={conditions} heatIndex={heatIndex} />

      <p className="text-[11px] leading-relaxed text-slate-500">
        Scores are heuristic estimates from demo inputs, not a medical or safety assessment.
      </p>
    </section>
  );
}

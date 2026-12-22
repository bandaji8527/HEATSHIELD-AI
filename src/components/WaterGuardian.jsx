import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Droplets,
  HardDrive,
  HelpCircle,
  LocateFixed,
  MessageSquarePlus,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import Card from './ui/Card.jsx';
import Badge from './ui/Badge.jsx';
import StatusDot from './ui/StatusDot.jsx';
import { useToast } from './ui/Toast.jsx';
import {
  DUPLICATE_MIN,
  REPORT_STATUSES,
  STALE_MIN,
  STATUS_META,
  formatRelative,
} from '../lib/water.js';

const FILTERS = ['All', 'Available', 'Low', 'Unavailable', 'Unknown'];
const SUMMARY_STATUSES = ['Available', 'Low', 'Unavailable', 'Unknown'];

// Tailwind classes for the colored report buttons (selected / idle).
const REPORT_BUTTON_STYLES = {
  Available: {
    on: 'border-teal-400/60 bg-teal-400/20 text-teal-200',
    off: 'border-white/10 text-slate-300 hover:border-teal-400/40 hover:text-teal-200',
  },
  Low: {
    on: 'border-amber-400/60 bg-amber-400/20 text-amber-200',
    off: 'border-white/10 text-slate-300 hover:border-amber-400/40 hover:text-amber-200',
  },
  Unavailable: {
    on: 'border-coral-400/60 bg-coral-400/20 text-coral-300',
    off: 'border-white/10 text-slate-300 hover:border-coral-400/40 hover:text-coral-300',
  },
};

const UNKNOWN_DERIVED = {
  status: 'Unknown',
  lastReportedAt: null,
  stale: false,
  unverified: false,
  conflict: false,
  counts: { Available: 0, Low: 0, Unavailable: 0 },
  reportCount: 0,
  freshCount: 0,
};

/** Trust badges for a derived station status. Exported for reuse. */
export function TrustBadges({ derived }) {
  const d = derived || UNKNOWN_DERIVED;

  if (d.status === 'Unknown' || d.reportCount === 0) {
    return (
      <Badge tone="slate" icon={HelpCircle}>
        No reports
      </Badge>
    );
  }
  if (d.stale) {
    return (
      <Badge tone="slate" icon={Clock} title={`All reports are older than ${STALE_MIN / 60} h`}>
        Stale – last known
      </Badge>
    );
  }

  const badges = [];
  if (d.conflict) {
    const breakdown = REPORT_STATUSES.filter((s) => d.counts[s] > 0)
      .map((s) => `${d.counts[s]} ${STATUS_META[s].label}`)
      .join(' · ');
    badges.push(
      <Badge key="conflict" tone="amber" icon={AlertTriangle} title="Recent reports disagree">
        Conflicting reports
      </Badge>,
      <span key="breakdown" className="text-[11px] text-amber-200/80">
        {breakdown}
      </span>,
    );
  } else if (d.unverified) {
    badges.push(
      <Badge key="unverified" tone="neutral" title="Only one recent report">
        Unverified
      </Badge>,
    );
  } else if (d.freshCount >= 2) {
    badges.push(
      <Badge key="verified" tone="teal" icon={ShieldCheck} title={`${d.freshCount} recent agreeing reports`}>
        Verified
      </Badge>,
    );
  }
  return <>{badges}</>;
}

function ReportForm({ station, onSubmit, onCancel }) {
  const [choice, setChoice] = useState(null);

  return (
    <form
      className="mt-3 rounded-xl border border-white/10 bg-navy-900/60 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (choice) onSubmit(choice);
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-300" id={`report-label-${station.id}`}>
          What's the water status at {station.name}?
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="-m-1 rounded-lg p-1 text-slate-500 hover:bg-white/5 hover:text-slate-200"
          aria-label="Close report form"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div
        className="mt-2 grid grid-cols-3 gap-2"
        role="radiogroup"
        aria-labelledby={`report-label-${station.id}`}
      >
        {REPORT_STATUSES.map((s) => {
          const selected = choice === s;
          const style = REPORT_BUTTON_STYLES[s];
          return (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setChoice(s)}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                selected ? style.on : style.off
              }`}
            >
              <StatusDot color={STATUS_META[s].color} />
              {STATUS_META[s].label}
            </button>
          );
        })}
      </div>
      <button
        type="submit"
        disabled={!choice}
        className="mt-3 w-full rounded-lg bg-teal-500 px-3 py-2 text-xs font-semibold text-navy-950 transition-colors hover:bg-teal-400 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-slate-500"
      >
        Submit report
      </button>
    </form>
  );
}

function StationRow({ station, derived, now, isOpen, onToggle, onLocate, onSubmit }) {
  const d = derived || UNKNOWN_DERIVED;
  const meta = STATUS_META[d.status] || STATUS_META.Unknown;

  return (
    <li className="rounded-xl border border-white/5 bg-white/[0.02] p-3 transition-colors hover:border-white/10">
      <div className="flex items-start gap-3">
        <span className="mt-1.5">
          <StatusDot color={meta.color} size="md" pulse={d.status === 'Available' && !d.stale} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate text-sm font-medium text-slate-100">{station.name}</p>
            <span
              className={`shrink-0 text-xs font-semibold ${d.stale ? 'opacity-70' : ''}`}
              style={{ color: meta.color }}
            >
              {meta.label}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {station.type} · Last reported {formatRelative(d.lastReportedAt, now)}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <TrustBadges derived={d} />
          </div>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => onLocate(station.id)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-xs text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-cyan-200"
            >
              <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
              Locate
            </button>
            <button
              type="button"
              onClick={() => onToggle(station.id)}
              aria-expanded={isOpen}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                isOpen
                  ? 'border-teal-400/40 bg-teal-400/10 text-teal-200'
                  : 'border-white/10 text-slate-300 hover:border-teal-400/40 hover:text-teal-200'
              }`}
            >
              <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
              Report
            </button>
          </div>
        </div>
      </div>
      {isOpen && (
        <ReportForm
          station={station}
          onSubmit={(status) => onSubmit(station.id, status)}
          onCancel={() => onToggle(station.id)}
        />
      )}
    </li>
  );
}

export default function WaterGuardian({
  stations = [],
  derived = {},
  now = Date.now(),
  submitReport,
  reset,
  persistent = false,
  onFocusStation,
}) {
  const { notify } = useToast();
  const [filter, setFilter] = useState('All');
  const [openId, setOpenId] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const summary = useMemo(() => {
    const counts = { Available: 0, Low: 0, Unavailable: 0, Unknown: 0 };
    for (const s of stations) {
      const status = derived[s.id]?.status || 'Unknown';
      counts[status] = (counts[status] || 0) + 1;
    }
    return counts;
  }, [stations, derived]);

  const visible = useMemo(
    () =>
      filter === 'All'
        ? stations
        : stations.filter((s) => (derived[s.id]?.status || 'Unknown') === filter),
    [stations, derived, filter],
  );

  const handleToggle = (id) => setOpenId((cur) => (cur === id ? null : id));

  const handleLocate = (id) => {
    if (typeof onFocusStation === 'function') onFocusStation(id);
  };

  const handleSubmit = (stationId, status) => {
    const result =
      typeof submitReport === 'function'
        ? submitReport(stationId, status)
        : { ok: false, reason: 'invalid', message: 'Reporting is unavailable.' };
    const name = stations.find((s) => s.id === stationId)?.name || 'station';

    if (result?.ok) {
      if (result.reason === 'storage') {
        notify({ tone: 'warning', title: `Reported ${status} · ${name}`, message: result.message });
      } else {
        notify({ tone: 'success', title: `Reported ${status} · ${name}`, message: result.message });
      }
      setOpenId(null);
    } else if (result?.reason === 'duplicate') {
      notify({ tone: 'warning', title: 'Duplicate report ignored', message: result.message });
    } else {
      notify({
        tone: 'error',
        title: 'Report not submitted',
        message: result?.message || 'Please choose a valid station and status.',
      });
    }
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setConfirmReset(false);
    setOpenId(null);
    if (typeof reset === 'function') reset();
    notify({
      tone: 'info',
      title: 'Demo reports reset',
      message: 'Water reports were restored to the seeded demo data.',
    });
  };

  return (
    <Card
      title="Water Guardian"
      subtitle="Crowd-sourced refill status"
      icon={Droplets}
      action={<Badge tone="cyan">Community reports · demo</Badge>}
    >
      {/* Summary chips */}
      <div className="flex flex-wrap gap-1.5" aria-label="Station status summary">
        {SUMMARY_STATUSES.map((s) => (
          <span
            key={s}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-slate-300"
          >
            <StatusDot color={STATUS_META[s].color} />
            <span className="font-semibold text-slate-100">{summary[s]}</span>
            {STATUS_META[s].label}
          </span>
        ))}
      </div>

      {/* Filter segmented control */}
      <div
        className="mt-3 flex overflow-x-auto rounded-xl border border-white/10 bg-navy-900/60 p-1"
        role="tablist"
        aria-label="Filter stations by status"
      >
        {FILTERS.map((f) => {
          const active = filter === f;
          return (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f)}
              className={`flex-1 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-medium transition-colors ${
                active ? 'bg-teal-400/15 text-teal-200' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {f}
            </button>
          );
        })}
      </div>

      {/* Station list */}
      {visible.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-slate-400">
          No stations with status “{filter}”.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {visible.map((station) => (
            <StationRow
              key={station.id}
              station={station}
              derived={derived[station.id]}
              now={now}
              isOpen={openId === station.id}
              onToggle={handleToggle}
              onLocate={handleLocate}
              onSubmit={handleSubmit}
            />
          ))}
        </ul>
      )}

      {/* Footer */}
      <footer className="mt-4 space-y-3 border-t border-white/5 pt-3 text-[11px] leading-relaxed text-slate-400">
        <ul className="list-disc space-y-0.5 pl-4">
          <li>Reports older than {STALE_MIN / 60} h are stale and shown as last known status.</li>
          <li>Duplicate reports from you within {DUPLICATE_MIN} min are ignored.</li>
          <li>Status is weighted toward recent, agreeing reports.</li>
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5">
            <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
            {persistent ? 'Saved in this browser' : 'Storage unavailable – session only'}
          </span>
          <div className="flex items-center gap-1.5">
            {confirmReset && (
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg px-2 py-1 text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              onClick={handleReset}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-medium transition-colors ${
                confirmReset
                  ? 'border-coral-400/50 bg-coral-400/15 text-coral-300'
                  : 'border-white/10 text-slate-300 hover:border-white/20 hover:text-slate-100'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {confirmReset ? 'Confirm reset' : 'Reset demo reports'}
            </button>
          </div>
        </div>
      </footer>
    </Card>
  );
}

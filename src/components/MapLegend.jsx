import { useEffect, useId, useRef, useState } from 'react';
import { useMap } from 'react-leaflet';
import { ChevronDown, Info } from 'lucide-react';
import { scoreColor, scoreLabel } from '../lib/heatEngine.js';
import { STATUS_META } from '../lib/water.js';
import { useStopMapPropagation } from './MapControls.jsx';

const UNSCORABLE_COLOR = '#64748b';

// One sample score per band, matching the scoreColor thresholds (<35, <60, <75, >=75).
const SCORE_BANDS = [
  { sample: 0, range: '< 35' },
  { sample: 35, range: '35–59' },
  { sample: 60, range: '60–74' },
  { sample: 75, range: '≥ 75' },
].map((b) => ({ ...b, color: scoreColor(b.sample), label: scoreLabel(b.sample) }));

const STATION_ORDER = ['Available', 'Low', 'Unavailable', 'Unknown'];

function initiallyOpen() {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia('(min-width: 640px)').matches;
}

function RouteSwatch({ color, dashed }) {
  return (
    <svg width="22" height="8" viewBox="0 0 22 8" aria-hidden="true" className="shrink-0">
      <line
        x1="2"
        y1="4"
        x2="20"
        y2="4"
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={dashed ? '4 4' : undefined}
      />
    </svg>
  );
}

/** Bottom-left collapsible legend for route score colors and station status colors. */
export default function MapLegend() {
  const [open, setOpen] = useState(initiallyOpen);
  const ref = useStopMapPropagation();
  const bodyId = useId();
  const map = useMap();
  const openRef = useRef(open);
  openRef.current = open;

  // The legend sits above Leaflet's panes, so it would cover a popup opened near
  // the bottom-left. Collapse it while a popup is open and restore it afterwards.
  useEffect(() => {
    let restore = false;
    const onOpen = () => {
      if (openRef.current) {
        restore = true;
        setOpen(false);
      }
    };
    const onClose = () => {
      if (restore) {
        restore = false;
        setOpen(true);
      }
    };
    map.on('popupopen', onOpen);
    map.on('popupclose', onClose);
    return () => {
      map.off('popupopen', onOpen);
      map.off('popupclose', onClose);
    };
  }, [map]);

  return (
    <div
      ref={ref}
      className="glass absolute bottom-3 left-3 z-[1000] w-56 max-w-[calc(100%-1.5rem)] !rounded-xl text-xs text-slate-300"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={bodyId}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 font-medium text-slate-100 hover:text-teal-300"
      >
        <span className="inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
          Legend
        </span>
        <ChevronDown
          className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div id={bodyId} className="max-h-[50vh] space-y-3 overflow-y-auto px-3 pb-3">
          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Route heat score
            </p>
            <ul className="space-y-1">
              {SCORE_BANDS.map((b) => (
                <li key={b.sample} className="flex items-center gap-2">
                  <RouteSwatch color={b.color} />
                  <span className="flex-1">{b.label}</span>
                  <span className="tabular-nums text-slate-500">{b.range}</span>
                </li>
              ))}
              <li className="flex items-center gap-2">
                <RouteSwatch color={UNSCORABLE_COLOR} dashed />
                <span className="flex-1">Unscorable</span>
              </li>
            </ul>
            <p className="mt-1.5 text-[11px] text-slate-400">Selected route is thicker.</p>
          </div>

          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Water stations
            </p>
            <ul className="grid grid-cols-2 gap-x-2 gap-y-1">
              {STATION_ORDER.map((s) => (
                <li key={s} className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full border-2 border-navy-900"
                    style={{ backgroundColor: STATUS_META[s].color }}
                    aria-hidden="true"
                  />
                  {STATUS_META[s].label}
                </li>
              ))}
            </ul>
            <p className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-400">
              <span
                className="h-3 w-3 shrink-0 rounded-full border border-dashed border-slate-400 bg-slate-400/40"
                aria-hidden="true"
              />
              Dashed outline = stale report
            </p>
          </div>

          <p className="border-t border-white/10 pt-2 text-[10px] text-slate-500">
            Heuristic estimates · demo data
          </p>
        </div>
      )}
    </div>
  );
}

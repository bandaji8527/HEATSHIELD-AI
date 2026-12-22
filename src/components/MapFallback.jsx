import { Droplets, List, RefreshCw, WifiOff, X } from 'lucide-react';

/**
 * Overlay shown when map tiles fail to load (or the browser is offline).
 * The dimmed backdrop ignores pointer events so routes stay visible and the
 * map stays usable; only the card itself is interactive.
 */
export default function MapFallback({ offline, onRetry, onOpenPanel, onDismiss }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-[1010] flex items-center justify-center bg-navy-950/50 p-4">
      <div
        role="alert"
        className="glass pointer-events-auto w-full max-w-sm animate-fade-in border-amber-400/30 bg-navy-800/90 p-5"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/10 text-amber-300">
            <WifiOff className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-slate-100">Map tiles couldn't load</h3>
            <p className="mt-1 text-xs text-slate-400">
              {offline
                ? 'You appear to be offline, so OpenStreetMap tiles are unavailable.'
                : 'OpenStreetMap could not be reached. You may be offline or the tile server is blocked.'}{' '}
              Routes and water stations are still drawn on the map and are available in the Routes
              and Water panels.
            </p>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss"
            title="Dismiss"
            className="-mr-1 -mt-1 rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-teal-400/30 bg-teal-400/10 px-3 py-2 text-xs font-medium text-teal-300 hover:bg-teal-400/20 sm:col-span-2"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry tiles
          </button>
          <button
            type="button"
            onClick={() => onOpenPanel?.('routes')}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            Open route list
          </button>
          <button
            type="button"
            onClick={() => onOpenPanel?.('water')}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
          >
            <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
            Open water stations
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg px-3 py-2 text-xs font-medium text-slate-400 hover:bg-white/5 hover:text-slate-200 sm:col-span-2"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}

import { useCallback, useEffect } from 'react';
import L from 'leaflet';
import { useMap } from 'react-leaflet';
import { Droplets, LocateFixed, Minus, Plus } from 'lucide-react';
import { scoreColor } from '../lib/heatEngine.js';

const UNSCORABLE_COLOR = '#64748b';
const FIT_PADDING = [48, 48];

/**
 * Stops clicks, double-clicks and wheel events on an overlay element from
 * reaching the Leaflet map, so pressing a button never pans or zooms it.
 */
export function useStopMapPropagation() {
  // Callback ref so the handlers attach whenever the element (re)mounts.
  return useCallback((el) => {
    if (!el) return;
    L.DomEvent.disableClickPropagation(el);
    L.DomEvent.disableScrollPropagation(el);
  }, []);
}

/** Calls map.invalidateSize() after mount and whenever the container resizes. */
export function MapAutoResize() {
  const map = useMap();
  useEffect(() => {
    let frame = 0;
    const invalidate = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => map.invalidateSize());
    };
    const timer = setTimeout(invalidate, 0);
    let observer = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(invalidate);
      observer.observe(map.getContainer());
    }
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [map]);
  return null;
}

function ControlButton({ label, onClick, active, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active === undefined ? undefined : active}
      className={`flex h-10 w-10 items-center justify-center transition-colors ${
        active
          ? 'bg-teal-400/15 text-teal-300 hover:bg-teal-400/25'
          : 'text-slate-200 hover:bg-white/10 hover:text-teal-300'
      }`}
    >
      {children}
    </button>
  );
}

/** Top-right vertical stack: zoom in/out, recenter on all routes, toggle water stations. */
export function MapControls({ routesBoundsValue, fallbackCenter, showStations, onToggleStations }) {
  const map = useMap();
  const ref = useStopMapPropagation();

  const recenter = () => {
    if (routesBoundsValue && routesBoundsValue.isValid()) {
      map.fitBounds(routesBoundsValue, { padding: FIT_PADDING, animate: true });
    } else if (fallbackCenter) {
      map.setView(fallbackCenter, map.getZoom(), { animate: true });
    }
  };

  return (
    <div
      ref={ref}
      className="glass absolute right-3 top-3 z-[1000] flex flex-col divide-y divide-white/10 overflow-hidden !rounded-xl"
    >
      <ControlButton label="Zoom in" onClick={() => map.zoomIn()}>
        <Plus className="h-4 w-4" aria-hidden="true" />
      </ControlButton>
      <ControlButton label="Zoom out" onClick={() => map.zoomOut()}>
        <Minus className="h-4 w-4" aria-hidden="true" />
      </ControlButton>
      <ControlButton label="Recenter on all routes" onClick={recenter}>
        <LocateFixed className="h-4 w-4" aria-hidden="true" />
      </ControlButton>
      <ControlButton
        label={showStations ? 'Hide water stations' : 'Show water stations'}
        onClick={() => onToggleStations?.()}
        active={Boolean(showStations)}
      >
        <Droplets className="h-4 w-4" aria-hidden="true" />
      </ControlButton>
    </div>
  );
}

/** Top-left chips to switch the selected route, each with its score color dot. */
export function RouteSwitcher({ routes, scoreById, selectedRouteId, onSelectRoute }) {
  const ref = useStopMapPropagation();
  if (!routes || routes.length === 0) return null;

  return (
    <div
      ref={ref}
      role="group"
      aria-label="Select route"
      className="absolute left-3 right-16 top-3 z-[1000] flex flex-wrap gap-1.5 sm:right-auto"
    >
      {routes.map((route) => {
        const score = scoreById[route.id] || null;
        const selected = route.id === selectedRouteId;
        const color = score ? scoreColor(score.total) : UNSCORABLE_COLOR;
        const label = `${route.name}${score ? ` · score ${score.total.toFixed(1)}` : ' · not scorable'}`;
        return (
          <button
            key={route.id}
            type="button"
            onClick={() => onSelectRoute?.(route.id)}
            aria-pressed={selected}
            title={label}
            className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium shadow-lg backdrop-blur-md transition-colors ${
              selected
                ? 'border-teal-400/50 bg-navy-700/90 text-slate-100'
                : 'border-white/10 bg-navy-800/70 text-slate-300 hover:border-white/20 hover:text-slate-100'
            }`}
          >
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{
                backgroundColor: score ? color : 'transparent',
                border: score ? 'none' : `1.5px dashed ${color}`,
              }}
              aria-hidden="true"
            />
            <span className="truncate">{route.name}</span>
            {score && <span className="tabular-nums text-slate-400">{score.total.toFixed(0)}</span>}
          </button>
        );
      })}
    </div>
  );
}

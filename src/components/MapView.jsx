import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer, Tooltip, useMap } from 'react-leaflet';
import { AlertTriangle, Clock, Droplets, HelpCircle } from 'lucide-react';
import { DEMO_CENTER, ROUTE_ENDPOINTS } from '../data/demo.js';
import { scoreColor } from '../lib/heatEngine.js';
import { STATUS_META, formatRelative } from '../lib/water.js';
import Badge from './ui/Badge.jsx';
import MapFallback from './MapFallback.jsx';
import MapLegend from './MapLegend.jsx';
import { MapAutoResize, MapControls, RouteSwitcher } from './MapControls.jsx';
import './MapView.css';

const DEFAULT_ZOOM = 16;
const TILE_FAIL_THRESHOLD = 3;
const UNSCORABLE_COLOR = '#64748b';
const FIT_PADDING = [48, 48];
// Keep popups clear of the route chips (top-left), map controls (right) and the
// collapsed legend / attribution (bottom) when Leaflet auto-pans to show them.
const POPUP_PAD_TOP_LEFT = [16, 64];
const POPUP_PAD_BOTTOM_RIGHT = [64, 56];

const STATUS_TONE = {
  Available: 'teal',
  Low: 'amber',
  Unavailable: 'coral',
  Unknown: 'slate',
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

/** Leaflet bounds covering every route path, or null when no route has points. */
export function routesBounds(routes) {
  const points = (routes || []).flatMap((r) => (Array.isArray(r?.path) ? r.path : []));
  return points.length > 0 ? L.latLngBounds(points) : null;
}

/** Fits the map to the selected route whenever the selection changes. */
function FitSelectedRoute({ routes, selectedRouteId }) {
  const map = useMap();
  useEffect(() => {
    const route = (routes || []).find((r) => r.id === selectedRouteId);
    if (!route || !Array.isArray(route.path) || route.path.length === 0) return;
    map.fitBounds(L.latLngBounds(route.path), { padding: FIT_PADDING, animate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, selectedRouteId]);
  return null;
}

/** Flies to the focused station and opens its popup once the move finishes. */
function FocusStation({ stations, focusStationId, markerRefs }) {
  const map = useMap();
  useEffect(() => {
    if (!focusStationId) return undefined;
    const station = (stations || []).find((s) => s.id === focusStationId);
    if (!station) return undefined;

    const openPopup = () => markerRefs.current[focusStationId]?.openPopup();
    map.once('moveend', openPopup);
    map.flyTo([station.lat, station.lng], Math.max(map.getZoom(), 17), { duration: 0.8 });
    return () => map.off('moveend', openPopup);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, focusStationId]);
  return null;
}

function StationPopup({ station, derived, now, onOpenPanel }) {
  const meta = STATUS_META[derived.status] || STATUS_META.Unknown;
  const { counts } = derived;
  const conflictText = ['Available', 'Low', 'Unavailable']
    .filter((s) => counts[s] > 0)
    .map((s) => `${counts[s]} ${s}`)
    .join(' · ');

  return (
    <div className="w-56 space-y-2 text-slate-200">
      <div>
        <p className="font-display text-sm font-semibold text-slate-100">{station.name}</p>
        <p className="text-xs text-slate-400">{station.type}</p>
      </div>
      <div className="flex flex-wrap gap-1">
        <Badge tone={STATUS_TONE[derived.status] || 'slate'}>{meta.label}</Badge>
        {derived.unverified && (
          <Badge tone="cyan" icon={HelpCircle} title="Only one recent report">
            Unverified
          </Badge>
        )}
        {derived.conflict && (
          <Badge tone="orange" icon={AlertTriangle} title={conflictText}>
            Conflicting reports
          </Badge>
        )}
        {derived.stale && (
          <Badge tone="slate" icon={Clock} title="No reports in the last 120 minutes">
            Stale
          </Badge>
        )}
      </div>
      {derived.conflict && <p className="text-[11px] text-slate-400">{conflictText}</p>}
      <p className="text-xs text-slate-400">
        Last reported {formatRelative(derived.lastReportedAt, now)}
      </p>
      <button
        type="button"
        onClick={() => onOpenPanel?.('water')}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-teal-400/30 bg-teal-400/10 px-3 py-1.5 text-xs font-medium text-teal-300 transition-colors hover:bg-teal-400/20"
      >
        <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
        Report status
      </button>
    </div>
  );
}

export default function MapView({
  routes,
  ranking,
  stations,
  derived,
  now,
  selectedRouteId,
  onSelectRoute,
  showStations,
  onToggleStations,
  focusStationId,
  onOpenPanel,
}) {
  const [tileErrors, setTileErrors] = useState(0);
  const [tileKey, setTileKey] = useState(0);
  const [fallbackDismissed, setFallbackDismissed] = useState(false);
  const [offline, setOffline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false,
  );
  const markerRefs = useRef({});

  const tilesFailed = offline || tileErrors >= TILE_FAIL_THRESHOLD;

  // Reset the error count and remount the TileLayer so every tile is requested again.
  const retryTiles = useCallback(() => {
    setTileErrors(0);
    setTileKey((k) => k + 1);
    setFallbackDismissed(false);
    setOffline(typeof navigator !== 'undefined' && navigator.onLine === false);
  }, []);

  useEffect(() => {
    const handleOnline = () => retryTiles();
    const handleOffline = () => {
      setOffline(true);
      setFallbackDismissed(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [retryTiles]);

  const tileHandlers = useMemo(() => ({ tileerror: () => setTileErrors((n) => n + 1) }), []);
  const bounds = useMemo(() => routesBounds(routes), [routes]);

  const scoreById = {};
  for (const s of ranking?.scored || []) {
    if (s?.route?.id != null) scoreById[s.route.id] = s.score;
  }

  return (
    <div className="relative h-full min-h-[420px] w-full overflow-hidden rounded-2xl border border-white/10 bg-navy-900 shadow-lg">
      <MapContainer
        center={DEMO_CENTER}
        zoom={DEFAULT_ZOOM}
        zoomControl={false}
        scrollWheelZoom
        className="h-full w-full"
        style={{ minHeight: 420 }}
      >
        <TileLayer
          key={tileKey}
          className="heatshield-tiles"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
          eventHandlers={tileHandlers}
        />

        {(routes || []).map((route) => {
          const score = scoreById[route.id] || null;
          const selected = route.id === selectedRouteId;
          const color = score ? scoreColor(score.total) : UNSCORABLE_COLOR;
          const handlers = { click: () => onSelectRoute?.(route.id) };
          const label = score ? `Score ${score.total.toFixed(1)}` : 'Not scorable';
          return (
            <PolylineGroup
              key={route.id}
              route={route}
              color={color}
              selected={selected}
              unscorable={!score}
              handlers={handlers}
              label={label}
            />
          );
        })}

        {[ROUTE_ENDPOINTS.start, ROUTE_ENDPOINTS.end].map((pt, i) => (
          <CircleMarker
            key={pt.name}
            center={pt.latlng}
            radius={7}
            pathOptions={{
              color: '#e2e8f0',
              weight: 3,
              fillColor: i === 0 ? '#22d3ee' : '#14b8a6',
              fillOpacity: 1,
            }}
          >
            <Tooltip direction="top" offset={[0, -6]} className="heatshield-tooltip">
              {i === 0 ? 'Start' : 'End'}: {pt.name}
            </Tooltip>
          </CircleMarker>
        ))}

        {showStations &&
          (stations || []).map((station) => {
            const d = derived?.[station.id] || UNKNOWN_DERIVED;
            const meta = STATUS_META[d.status] || STATUS_META.Unknown;
            return (
              <CircleMarker
                key={station.id}
                center={[station.lat, station.lng]}
                radius={8}
                ref={(layer) => {
                  if (layer) markerRefs.current[station.id] = layer;
                  else delete markerRefs.current[station.id];
                }}
                pathOptions={{
                  color: d.stale ? '#94a3b8' : '#0a1428',
                  weight: 2,
                  dashArray: d.stale ? '3 3' : null,
                  fillColor: meta.color,
                  fillOpacity: d.stale ? 0.45 : 0.95,
                  opacity: d.stale ? 0.7 : 1,
                }}
              >
                <Tooltip direction="top" offset={[0, -8]} className="heatshield-tooltip">
                  {station.name} · {meta.label}
                </Tooltip>
                <Popup autoPanPaddingTopLeft={POPUP_PAD_TOP_LEFT} autoPanPaddingBottomRight={POPUP_PAD_BOTTOM_RIGHT}>
                  <StationPopup station={station} derived={d} now={now} onOpenPanel={onOpenPanel} />
                </Popup>
              </CircleMarker>
            );
          })}

        <FitSelectedRoute routes={routes} selectedRouteId={selectedRouteId} />
        <FocusStation stations={stations} focusStationId={focusStationId} markerRefs={markerRefs} />
        <MapAutoResize />

        <RouteSwitcher
          routes={routes}
          scoreById={scoreById}
          selectedRouteId={selectedRouteId}
          onSelectRoute={onSelectRoute}
        />
        <MapControls
          routesBoundsValue={bounds}
          fallbackCenter={DEMO_CENTER}
          showStations={showStations}
          onToggleStations={onToggleStations}
        />
        <MapLegend />
      </MapContainer>

      {tilesFailed && !fallbackDismissed && (
        <MapFallback
          offline={offline}
          onRetry={retryTiles}
          onOpenPanel={onOpenPanel}
          onDismiss={() => setFallbackDismissed(true)}
        />
      )}
    </div>
  );
}

/** A route polyline, with a soft wide glow underlay when selected. */
function PolylineGroup({ route, color, selected, unscorable, handlers, label }) {
  const glowRef = useRef(null);
  const lineRef = useRef(null);
  // Leaflet z-order follows add order, so raise the selected route explicitly.
  useEffect(() => {
    if (!selected) return;
    glowRef.current?.bringToFront();
    lineRef.current?.bringToFront();
  }, [selected]);

  return (
    <>
      {selected && (
        <Polyline
          ref={glowRef}
          positions={route.path}
          interactive={false}
          pathOptions={{ color, weight: 18, opacity: 0.18, lineCap: 'round', lineJoin: 'round' }}
        />
      )}
      <Polyline
        ref={lineRef}
        positions={route.path}
        eventHandlers={handlers}
        pathOptions={{
          color,
          weight: selected ? 7 : 4,
          opacity: selected ? 1 : 0.55,
          dashArray: unscorable ? '8 8' : null,
          lineCap: 'round',
          lineJoin: 'round',
        }}
      >
        <Tooltip sticky className="heatshield-tooltip">
          <span className="font-semibold">{route.name}</span> · {label}
        </Tooltip>
      </Polyline>
    </>
  );
}

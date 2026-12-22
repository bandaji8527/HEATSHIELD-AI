import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Droplets, Map as MapIcon, Route as RouteIcon, ShieldAlert } from 'lucide-react';
import Header from './components/Header.jsx';
import ConditionsEditor from './components/ConditionsEditor.jsx';
import Dashboard from './components/Dashboard.jsx';
import MapView from './components/MapView.jsx';
import RoutePanel from './components/RoutePanel.jsx';
import WaterGuardian from './components/WaterGuardian.jsx';
import AlertPanel from './components/AlertPanel.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import StatusDot from './components/ui/StatusDot.jsx';
import { ToastProvider, useToast } from './components/ui/Toast.jsx';
import { DEFAULT_CONDITIONS, ROUTES, STATIONS } from './data/demo.js';
import { RISK_META, heatIndex as computeHeatIndex, rankRoutes, riskLevel } from './lib/heatEngine.js';
import { useWaterReports } from './hooks/useWaterReports.js';

const MOBILE_QUERY = '(max-width: 767px)';

const PANEL_TABS = [
  { id: 'routes', label: 'Routes', icon: RouteIcon },
  { id: 'water', label: 'Water', icon: Droplets },
  { id: 'alerts', label: 'Alerts', icon: ShieldAlert },
];

const MOBILE_TABS = [{ id: 'map', label: 'Map', icon: MapIcon }, ...PANEL_TABS];

/** Tracks a CSS media query so layout-dependent behavior matches the rendered breakpoint. */
function useMediaQuery(query) {
  const get = () => typeof window !== 'undefined' && window.matchMedia?.(query).matches === true;
  const [matches, setMatches] = useState(get);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener?.('change', onChange);
    return () => mql.removeEventListener?.('change', onChange);
  }, [query]);
  return matches;
}

function AppShell() {
  const { notify } = useToast();
  const isMobile = useMediaQuery(MOBILE_QUERY);

  const [conditions, setConditions] = useState(DEFAULT_CONDITIONS);
  const [editorOpen, setEditorOpen] = useState(false);
  const [selectedRouteId, setSelectedRouteId] = useState(
    () => rankRoutes(ROUTES, DEFAULT_CONDITIONS).recommended?.id ?? ROUTES[0].id,
  );
  const [showStations, setShowStations] = useState(true);
  const [focusStationId, setFocusStationId] = useState(null);
  const [activeTab, setActiveTab] = useState('routes');
  const [mobileView, setMobileView] = useState('map');

  const hi = useMemo(() => computeHeatIndex(conditions.temp, conditions.humidity), [conditions]);
  const level = useMemo(() => riskLevel(hi), [hi]);
  const ranking = useMemo(() => rankRoutes(ROUTES, conditions), [conditions]);
  const water = useWaterReports({ stations: STATIONS });

  // MapView's focus effect only reacts to id changes, so clear first and set the
  // id on the next tick; this lets the user re-focus the same station.
  const focusTimer = useRef(null);
  useEffect(() => () => clearTimeout(focusTimer.current), []);

  const openEditor = useCallback(() => setEditorOpen(true), []);
  const closeEditor = useCallback(() => setEditorOpen(false), []);

  const applyConditions = useCallback(
    (next) => {
      setConditions(next);
      setEditorOpen(false);
      const nextHi = computeHeatIndex(next.temp, next.humidity);
      const nextLevel = riskLevel(nextHi);
      notify({
        tone: 'info',
        title: 'Conditions updated',
        message: `${next.temp} °C, ${next.humidity}% humidity. Heat index ${nextHi.toFixed(1)} °C, ${RISK_META[nextLevel].label} risk.`,
      });
    },
    [notify],
  );

  const selectRoute = useCallback(
    (id) => {
      setSelectedRouteId(id);
      if (isMobile) setMobileView('map');
    },
    [isMobile],
  );

  // The map can sit below the fold (under the dashboard). Bring it into view when
  // a panel action targets it. On mobile the map section mounts on the next
  // render, so wait a frame; centering keeps it clear of the bottom navigation.
  const mapSectionRef = useRef(null);
  const revealTimer = useRef(null);
  useEffect(() => () => clearTimeout(revealTimer.current), []);
  const revealMap = useCallback(() => {
    clearTimeout(revealTimer.current);
    revealTimer.current = setTimeout(() => {
      mapSectionRef.current?.scrollIntoView?.({
        behavior: 'smooth',
        block: isMobile ? 'center' : 'nearest',
      });
    }, isMobile ? 50 : 0);
  }, [isMobile]);

  const showRouteOnMap = useCallback(
    (id) => {
      selectRoute(id);
      revealMap();
    },
    [selectRoute, revealMap],
  );

  const openPanel = useCallback(
    (tab) => {
      if (!PANEL_TABS.some((t) => t.id === tab)) return;
      setActiveTab(tab);
      if (isMobile) setMobileView(tab);
    },
    [isMobile],
  );

  const focusStation = useCallback(
    (id) => {
      setShowStations(true);
      setFocusStationId(null);
      // On mobile the map remounts when switching back to it; give it time to settle.
      const needsMount = isMobile && mobileView !== 'map';
      if (isMobile) setMobileView('map');
      revealMap();
      clearTimeout(focusTimer.current);
      focusTimer.current = setTimeout(() => setFocusStationId(id), needsMount ? 400 : 0);
    },
    [isMobile, mobileView, revealMap],
  );

  const toggleStations = useCallback(() => setShowStations((v) => !v), []);

  const riskMeta = RISK_META[level] || RISK_META.Low;
  const alertPulse = level === 'High' || level === 'Extreme';

  const renderPanel = (tab) => {
    switch (tab) {
      case 'routes':
        return (
          <ErrorBoundary label="Route comparison" key="routes">
            <RoutePanel
              ranking={ranking}
              conditions={conditions}
              heatIndex={hi}
              selectedRouteId={selectedRouteId}
              onSelectRoute={showRouteOnMap}
            />
          </ErrorBoundary>
        );
      case 'water':
        return (
          <ErrorBoundary label="Water Guardian" key="water">
            <WaterGuardian
              stations={STATIONS}
              derived={water.derived}
              now={water.now}
              submitReport={water.submitReport}
              reset={water.reset}
              persistent={water.persistent}
              onFocusStation={focusStation}
            />
          </ErrorBoundary>
        );
      case 'alerts':
        return (
          <ErrorBoundary label="Heat alerts" key="alerts">
            <AlertPanel
              conditions={conditions}
              heatIndex={hi}
              level={level}
              ranking={ranking}
              stations={STATIONS}
              reports={water.reports}
              now={water.now}
              onSelectRoute={showRouteOnMap}
              onFocusStation={focusStation}
            />
          </ErrorBoundary>
        );
      default:
        return null;
    }
  };

  const showMapSection = !isMobile || mobileView === 'map';

  return (
    <div className="flex min-h-full flex-col">
      <Header conditions={conditions} heatIndex={hi} level={level} onEditConditions={openEditor} />

      <div className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-4 sm:px-6 md:pb-6 lg:pt-5">
        <main className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_420px]">
          {/* Left column: dashboard + map */}
          {showMapSection && (
            <div className="flex min-w-0 flex-col gap-5">
              <section aria-label="Conditions summary">
                <ErrorBoundary label="Dashboard">
                  <Dashboard
                    conditions={conditions}
                    heatIndex={hi}
                    level={level}
                    ranking={ranking}
                    stations={STATIONS}
                    derived={water.derived}
                    selectedRouteId={selectedRouteId}
                    onSelectRoute={selectRoute}
                    onOpenPanel={openPanel}
                  />
                </ErrorBoundary>
              </section>

              <section
                ref={mapSectionRef}
                aria-label="Route and water station map"
                className="scroll-mt-24 h-[60vh] min-h-[420px] lg:h-[calc(100vh-7rem)] lg:min-h-[520px]"
              >
                <ErrorBoundary label="Map">
                  <MapView
                    routes={ROUTES}
                    ranking={ranking}
                    stations={STATIONS}
                    derived={water.derived}
                    now={water.now}
                    selectedRouteId={selectedRouteId}
                    onSelectRoute={selectRoute}
                    showStations={showStations}
                    onToggleStations={toggleStations}
                    focusStationId={focusStationId}
                    onOpenPanel={openPanel}
                  />
                </ErrorBoundary>
              </section>
            </div>
          )}

          {/* Right column (tablet/desktop): tabbed panel */}
          {!isMobile && (
            <aside className="min-w-0 lg:sticky lg:top-[5.25rem] lg:self-start">
              <div className="glass flex flex-col overflow-hidden lg:max-h-[calc(100vh-6rem)]">
                <div
                  role="tablist"
                  aria-label="Panels"
                  className="m-3 grid shrink-0 grid-cols-3 gap-1 rounded-xl border border-white/10 bg-navy-950/60 p-1"
                >
                  {PANEL_TABS.map((t) => {
                    const Icon = t.icon;
                    const active = activeTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="tab"
                        id={`tab-${t.id}`}
                        aria-selected={active}
                        aria-controls="panel-content"
                        onClick={() => setActiveTab(t.id)}
                        className={`relative flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-gradient-to-r from-teal-500/25 to-cyan-500/20 text-teal-200 shadow-glow'
                            : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        {t.label}
                        {t.id === 'alerts' && (
                          <span className="ml-0.5" title={`${riskMeta.label} risk`}>
                            <StatusDot color={riskMeta.color} pulse={alertPulse} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div
                  id="panel-content"
                  role="tabpanel"
                  aria-labelledby={`tab-${activeTab}`}
                  className="min-h-0 flex-1 overflow-auto px-4 pb-4"
                >
                  {renderPanel(activeTab)}
                </div>
              </div>
            </aside>
          )}

          {/* Mobile: one panel at a time, chosen from the bottom navigation */}
          {isMobile && mobileView !== 'map' && (
            <section className="glass min-w-0 p-4 animate-fade-in">{renderPanel(mobileView)}</section>
          )}
        </main>

        <footer className="mt-6 flex flex-col gap-1 border-t border-white/5 pt-4 text-center text-[11px] text-slate-500 sm:flex-row sm:justify-between sm:text-left">
          <p>HEATSHIELD AI · SDG 11 &amp; 13 · Demo MVP — heuristic estimates, not medical advice</p>
          <p>
            Map data &copy;{' '}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noopener noreferrer"
              className="text-teal-400 hover:text-teal-300"
            >
              OpenStreetMap
            </a>{' '}
            contributors
          </p>
        </footer>
      </div>

      {/* Mobile bottom navigation */}
      {isMobile && (
        <nav
          aria-label="Primary"
          className="fixed inset-x-0 bottom-0 z-[1050] border-t border-white/10 bg-navy-900/85 backdrop-blur-md"
          style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
        >
          <div className="mx-auto grid max-w-md grid-cols-4 gap-1 px-2 pt-2">
            {MOBILE_TABS.map((t) => {
              const Icon = t.icon;
              const active = mobileView === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setMobileView(t.id);
                    if (t.id !== 'map') setActiveTab(t.id);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium transition-colors ${
                    active ? 'bg-teal-400/10 text-teal-300' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="relative">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    {t.id === 'alerts' && (
                      <span className="absolute -right-1.5 -top-1">
                        <StatusDot color={riskMeta.color} pulse={alertPulse} />
                      </span>
                    )}
                  </span>
                  {t.label}
                  {active && (
                    <span className="absolute inset-x-5 -top-2 h-0.5 rounded-full bg-teal-400" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <ConditionsEditor open={editorOpen} conditions={conditions} onClose={closeEditor} onApply={applyConditions} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary label="HEATSHIELD AI">
      <ToastProvider>
        <AppShell />
      </ToastProvider>
    </ErrorBoundary>
  );
}

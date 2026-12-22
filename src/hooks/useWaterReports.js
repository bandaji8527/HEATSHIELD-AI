import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { STATIONS, createSeedReports } from '../data/demo.js';
import {
  getReporterId,
  getStorage,
  loadReports,
  resetReports,
  saveReports,
} from '../lib/storage.js';
import { REPORT_STATUSES, deriveStationStatus, isDuplicate } from '../lib/water.js';

const TICK_MS = 30 * 1000;

function makeReportId() {
  return 'r-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
}

/**
 * Crowd-sourced water report state: persisted reports, a 30 s ticking clock,
 * derived per-station status, submit (with duplicate detection) and reset.
 */
export function useWaterReports({ stations = STATIONS } = {}) {
  const [reports, setReports] = useState(() => loadReports(createSeedReports(Date.now())));
  const [now, setNow] = useState(() => Date.now());
  const [persistent] = useState(() => getStorage() !== null);

  // Latest reports for synchronous duplicate checks inside submitReport.
  const reportsRef = useRef(reports);
  reportsRef.current = reports;

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, []);

  const derived = useMemo(() => {
    const map = {};
    for (const station of stations) {
      map[station.id] = deriveStationStatus(station.id, reports, now);
    }
    return map;
  }, [stations, reports, now]);

  const submitReport = useCallback(
    (stationId, status) => {
      const known = stations.some((s) => s.id === stationId);
      if (!known || !REPORT_STATUSES.includes(status)) {
        return {
          ok: false,
          reason: 'invalid',
          message: 'Please choose a valid station and status.',
        };
      }

      const timestamp = Date.now();
      const report = {
        id: makeReportId(),
        stationId,
        status,
        timestamp,
        reporterId: getReporterId(),
      };

      const current = reportsRef.current;
      if (isDuplicate(report, current)) {
        setNow(timestamp);
        return {
          ok: false,
          reason: 'duplicate',
          message: 'You already reported this status for this station in the last 10 minutes.',
        };
      }

      const next = [...current, report];
      reportsRef.current = next;
      setReports(next);
      setNow(timestamp);

      if (!saveReports(next)) {
        return {
          ok: true,
          reason: 'storage',
          message: 'Report added for this session only; it could not be saved on this device.',
        };
      }
      return { ok: true, message: 'Thanks! Your report was saved.' };
    },
    [stations],
  );

  const reset = useCallback(() => {
    const timestamp = Date.now();
    const seed = resetReports(createSeedReports(timestamp));
    reportsRef.current = seed;
    setReports(seed);
    setNow(timestamp);
  }, []);

  return { reports, now, derived, submitReport, reset, persistent };
}

export default useWaterReports;

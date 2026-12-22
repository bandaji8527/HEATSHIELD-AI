// Water Guardian logic: duplicate detection, station status derivation,
// relative time formatting and distance helpers. All functions are pure.

export const STALE_MIN = 120;
export const DUPLICATE_MIN = 10;
export const REPORT_STATUSES = ['Available', 'Low', 'Unavailable'];

export const STATUS_META = {
  Available: {
    label: 'Available',
    color: '#2dd4bf',
    description: 'Water reported available.',
  },
  Low: {
    label: 'Low',
    color: '#fbbf24',
    description: 'Water reported running low.',
  },
  Unavailable: {
    label: 'Unavailable',
    color: '#f87171',
    description: 'Water reported unavailable.',
  },
  Unknown: {
    label: 'Unknown',
    color: '#94a3b8',
    description: 'No reports yet for this station.',
  },
};

const MIN_MS = 60 * 1000;
const MIN_WEIGHT = 0.05;
const EPS = 1e-9;

// Higher rank wins ties: Unavailable > Low > Available.
const STATUS_RANK = { Available: 0, Low: 1, Unavailable: 2 };

function isValidReport(r) {
  return (
    r != null &&
    typeof r === 'object' &&
    Object.prototype.hasOwnProperty.call(STATUS_RANK, r.status) &&
    Number.isFinite(r.timestamp)
  );
}

function idKey(r) {
  return r.id == null ? '' : String(r.id);
}

// Canonical "most recent first" ordering: timestamp desc, then status rank
// desc, then id asc. Total order for distinct reports, so results never
// depend on input array order.
function compareRecentFirst(a, b) {
  if (a.timestamp !== b.timestamp) return b.timestamp - a.timestamp;
  const rd = STATUS_RANK[b.status] - STATUS_RANK[a.status];
  if (rd !== 0) return rd;
  const ia = idKey(a);
  const ib = idKey(b);
  return ia < ib ? -1 : ia > ib ? 1 : 0;
}

function ageMin(timestamp, now) {
  return Math.max(0, (now - timestamp) / MIN_MS);
}

/**
 * True iff an existing report has the same station, status and reporter
 * within DUPLICATE_MIN minutes (inclusive) of the new report.
 */
export function isDuplicate(report, reports) {
  if (!report || !Array.isArray(reports)) return false;
  if (!Number.isFinite(report.timestamp)) return false;
  return reports.some(
    (r) =>
      r != null &&
      r.stationId === report.stationId &&
      r.status === report.status &&
      r.reporterId === report.reporterId &&
      Number.isFinite(r.timestamp) &&
      Math.abs(r.timestamp - report.timestamp) <= DUPLICATE_MIN * MIN_MS,
  );
}

/**
 * Derive a station's status from its reports. Order-independent.
 */
export function deriveStationStatus(stationId, reports, now) {
  const all = (Array.isArray(reports) ? reports : [])
    .filter((r) => isValidReport(r) && r.stationId === stationId)
    .sort(compareRecentFirst);

  const counts = { Available: 0, Low: 0, Unavailable: 0 };

  if (all.length === 0) {
    return {
      status: 'Unknown',
      lastReportedAt: null,
      stale: false,
      unverified: false,
      conflict: false,
      counts,
      reportCount: 0,
      freshCount: 0,
    };
  }

  const lastReportedAt = all[0].timestamp;
  const fresh = all.filter((r) => ageMin(r.timestamp, now) <= STALE_MIN);

  if (fresh.length === 0) {
    return {
      status: all[0].status,
      lastReportedAt,
      stale: true,
      unverified: false,
      conflict: false,
      counts,
      reportCount: all.length,
      freshCount: 0,
    };
  }

  // Sum weights in canonical order so float results are permutation-stable.
  const weights = { Available: 0, Low: 0, Unavailable: 0 };
  for (const r of fresh) {
    const w = Math.max(1 - ageMin(r.timestamp, now) / STALE_MIN, MIN_WEIGHT);
    weights[r.status] += w;
    counts[r.status] += 1;
  }

  let best = -Infinity;
  for (const s of REPORT_STATUSES) {
    if (counts[s] > 0 && weights[s] > best) best = weights[s];
  }
  const tied = REPORT_STATUSES.filter(
    (s) => counts[s] > 0 && Math.abs(weights[s] - best) <= EPS,
  );

  let status;
  if (tied.length === 1) {
    status = tied[0];
  } else {
    const mostRecent = fresh.find((r) => tied.includes(r.status));
    status = mostRecent
      ? mostRecent.status
      : tied.sort((a, b) => STATUS_RANK[b] - STATUS_RANK[a])[0];
  }

  const distinct = REPORT_STATUSES.filter((s) => counts[s] > 0).length;

  return {
    status,
    lastReportedAt,
    stale: false,
    unverified: fresh.length === 1,
    conflict: distinct > 1,
    counts,
    reportCount: all.length,
    freshCount: fresh.length,
  };
}

/**
 * Relative time like "just now", "12 min ago", "3 h ago", "2 d ago".
 */
export function formatRelative(timestamp, now) {
  if (timestamp == null || !Number.isFinite(timestamp) || !Number.isFinite(now)) {
    return 'never';
  }
  const mins = Math.floor(Math.max(0, now - timestamp) / MIN_MS);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.floor(hours / 24)} d ago`;
}

const EARTH_RADIUS_KM = 6371;
const toRad = (d) => (d * Math.PI) / 180;

/** Great-circle distance in km between [lat, lng] points. */
export function haversineKm(a, b) {
  const [lat1, lng1] = a;
  const [lat2, lng2] = b;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Minimum distance in km from a station to any vertex of a path. */
export function distanceToPathKm(station, path) {
  if (!station || !Array.isArray(path) || path.length === 0) return Infinity;
  const p = [station.lat, station.lng];
  let min = Infinity;
  for (const v of path) {
    const d = haversineKm(p, v);
    if (d < min) min = d;
  }
  return min;
}

/**
 * Nearest station (to the path) whose derived status is a fresh Available.
 * Ties on distance are broken by station id. Returns null if none.
 */
export function nearestAvailableStation(stations, path, reports, now) {
  if (!Array.isArray(stations)) return null;
  let best = null;
  for (const station of stations) {
    const derived = deriveStationStatus(station.id, reports, now);
    if (derived.status !== 'Available' || derived.stale) continue;
    const distanceKm = distanceToPathKm(station, path);
    if (!Number.isFinite(distanceKm)) continue;
    if (
      best === null ||
      distanceKm < best.distanceKm ||
      (distanceKm === best.distanceKm && String(station.id) < String(best.station.id))
    ) {
      best = { station, distanceKm, derived };
    }
  }
  return best;
}

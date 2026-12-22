// Persistence for crowd-sourced water reports. Every storage access is wrapped
// in try/catch; invalid or unavailable storage falls back to seed data.

export const REPORTS_KEY = 'heatshield.waterReports.v1';
export const REPORTER_KEY = 'heatshield.reporterId';

const STATUSES = ['Available', 'Low', 'Unavailable'];

let memoryReporterId = null;

export function getStorage() {
  try {
    const s = globalThis.localStorage;
    if (!s) return null;
    const probe = '__heatshield_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

export function isValidReport(r) {
  return (
    r !== null &&
    typeof r === 'object' &&
    !Array.isArray(r) &&
    typeof r.id === 'string' &&
    typeof r.stationId === 'string' &&
    STATUSES.includes(r.status) &&
    typeof r.timestamp === 'number' &&
    Number.isFinite(r.timestamp) &&
    typeof r.reporterId === 'string'
  );
}

export function isValidReportArray(x) {
  return Array.isArray(x) && x.every(isValidReport);
}

export function loadReports(seed, storage = getStorage()) {
  if (!storage) return seed;
  try {
    const raw = storage.getItem(REPORTS_KEY);
    if (raw === null || raw === undefined) return seed;
    const parsed = JSON.parse(raw);
    return isValidReportArray(parsed) ? parsed : seed;
  } catch {
    return seed;
  }
}

export function saveReports(reports, storage = getStorage()) {
  if (!storage) return false;
  try {
    storage.setItem(REPORTS_KEY, JSON.stringify(reports));
    return true;
  } catch {
    return false;
  }
}

export function resetReports(seed, storage = getStorage()) {
  saveReports(seed, storage);
  return seed;
}

function randomId() {
  try {
    if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
      return globalThis.crypto.randomUUID().slice(0, 8);
    }
  } catch {
    // fall through
  }
  return Math.random().toString(36).slice(2, 10);
}

export function getReporterId(storage = getStorage()) {
  if (storage) {
    try {
      const existing = storage.getItem(REPORTER_KEY);
      if (typeof existing === 'string' && existing.length > 0) return existing;
      const id = 'user-' + randomId();
      storage.setItem(REPORTER_KEY, id);
      return id;
    } catch {
      // fall through to in-memory id
    }
  }
  if (!memoryReporterId) memoryReporterId = 'user-' + randomId();
  return memoryReporterId;
}

export function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(String(k)) ? map.get(String(k)) : null),
    setItem: (k, v) => {
      map.set(String(k), String(v));
    },
    removeItem: (k) => {
      map.delete(String(k));
    },
    clear: () => map.clear(),
  };
}

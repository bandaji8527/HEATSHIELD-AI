/**
 * HEATSHIELD AI demo data.
 *
 * ALL DATA IN THIS FILE IS DEMO DATA. Routes, water stations, seed reports and
 * weather conditions are illustrative inputs for a campus area near
 * 28.545, 77.192 (New Delhi). None of it is live, measured or authoritative.
 */

/** Map center for the demo campus area. [lat, lng] */
export const DEMO_CENTER = [28.5448, 77.1922];

/** Default demo weather conditions. */
export const DEFAULT_CONDITIONS = { temp: 38, humidity: 45 };

/** Quick-select condition presets for the conditions editor. */
export const CONDITION_PRESETS = [
  { id: 'mild', label: 'Mild', temp: 26, humidity: 50 },
  { id: 'hot', label: 'Hot', temp: 38, humidity: 45 },
  { id: 'extreme', label: 'Extreme', temp: 44, humidity: 55 },
];

const START = [28.5405, 77.188];
const END = [28.549, 77.1965];

/** Shared start and end points for both demo routes. */
export const ROUTE_ENDPOINTS = {
  start: { name: 'Main Gate', latlng: START },
  end: { name: 'Central Library', latlng: END },
};

/** Two demo walking routes between Main Gate and Central Library. */
export const ROUTES = [
  {
    id: 'direct',
    name: 'Direct Route',
    tagline: 'Shortest walk along the open main road',
    distanceKm: 1.4,
    durationMin: 18,
    shadePct: 15,
    path: [
      START,
      [28.5413, 77.1884],
      [28.5422, 77.1889],
      [28.5431, 77.1895],
      [28.544, 77.1902],
      [28.5449, 77.191],
      [28.5457, 77.1919],
      [28.5465, 77.1929],
      [28.5472, 77.1939],
      [28.5479, 77.1948],
      [28.5485, 77.1957],
      END,
    ],
    features: ['Open main road', 'Little tree cover', 'Busy crossings'],
  },
  {
    id: 'shaded',
    name: 'Shaded Route',
    tagline: 'Slightly longer, under trees and covered walkways',
    distanceKm: 1.7,
    durationMin: 22,
    shadePct: 65,
    path: [
      START,
      [28.5403, 77.1893],
      [28.5402, 77.1908],
      [28.5404, 77.1922],
      [28.5408, 77.1935],
      [28.5416, 77.1946],
      [28.5427, 77.1954],
      [28.544, 77.1959],
      [28.5454, 77.1962],
      [28.5467, 77.1964],
      [28.5479, 77.1965],
      END,
    ],
    features: ['Tree-lined avenue', 'Covered walkway', 'Passes 3 water stations'],
  },
];

/** Six demo water stations. Three sit on the shaded route, two on the direct route, one at the library. */
export const STATIONS = [
  { id: 'st-avenue-fountain', name: 'Avenue Fountain', lat: 28.5403, lng: 77.191, type: 'Fountain' },
  { id: 'st-hostel-cooler', name: 'Hostel Block Cooler', lat: 28.5417, lng: 77.1949, type: 'Water cooler' },
  { id: 'st-walkway-kiosk', name: 'Covered Walkway Kiosk', lat: 28.5455, lng: 77.1964, type: 'Refill kiosk' },
  { id: 'st-library-atrium', name: 'Library Atrium Fountain', lat: 28.5493, lng: 77.197, type: 'Fountain' },
  { id: 'st-canteen-cooler', name: 'Canteen Road Cooler', lat: 28.5441, lng: 77.19, type: 'Water cooler' },
  { id: 'st-sports-kiosk', name: 'Sports Complex Kiosk', lat: 28.5472, lng: 77.1937, type: 'Refill kiosk' },
];

const MIN = 60 * 1000;

/**
 * Build seed water reports relative to `now` so the demo always shows:
 * - Avenue Fountain: two fresh agreeing Available reports (verified)
 * - Hostel Block Cooler: fresh Low reports
 * - Covered Walkway Kiosk: conflicting fresh reports (Available vs Unavailable)
 * - Library Atrium Fountain: a single fresh report (unverified)
 * - Canteen Road Cooler: only stale reports (older than 120 min)
 * - Sports Complex Kiosk: no reports (Unknown)
 * @param {number} [now=Date.now()]
 * @returns {Array<{id:string, stationId:string, status:'Available'|'Low'|'Unavailable', timestamp:number, reporterId:string}>}
 */
export function createSeedReports(now = Date.now()) {
  const r = (n, stationId, status, minutesAgo, reporter) => ({
    id: `seed-${n}`,
    stationId,
    status,
    timestamp: now - minutesAgo * MIN,
    reporterId: `demo-user-${reporter}`,
  });
  return [
    r(1, 'st-avenue-fountain', 'Available', 12, 1),
    r(2, 'st-avenue-fountain', 'Available', 25, 2),
    r(3, 'st-hostel-cooler', 'Low', 18, 3),
    r(4, 'st-hostel-cooler', 'Low', 35, 4),
    r(5, 'st-walkway-kiosk', 'Available', 40, 5),
    r(6, 'st-walkway-kiosk', 'Unavailable', 15, 6),
    r(7, 'st-library-atrium', 'Available', 8, 7),
    r(8, 'st-canteen-cooler', 'Available', 150, 8),
    r(9, 'st-canteen-cooler', 'Low', 200, 9),
  ];
}

/** Disclaimer shown wherever demo values are displayed. */
export const DATA_DISCLAIMER =
  'Demo data: weather values, routes, water stations and seed reports are illustrative inputs, not live or measured data.';

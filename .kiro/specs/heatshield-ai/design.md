# Design Document: HEATSHIELD AI

## Overview

HEATSHIELD AI is a client-only React single-page app built with Vite, Tailwind CSS and react-leaflet. The repository is empty, so this is a greenfield build. All logic runs in the browser: pure scoring functions in `src/lib`, demo data in `src/data`, and UI components in `src/components`. Water reports persist in `localStorage`.

### Key decisions

| Decision | Choice | Reason |
|---|---|---|
| Backend | None | 3-hour scope; demo data plus localStorage covers every requirement. |
| Map | `react-leaflet` v4 + `leaflet` with OSM tiles | Free, no API key, React 18 compatible. |
| State | React `useState`/`useMemo` in `App`, a `useWaterReports` hook | Small app; no Redux needed. |
| Styling | Tailwind CSS v3 with a custom navy/teal/amber palette, Inter + Space Grotesk fonts | Fast, consistent premium styling. |
| Scoring | Additive, bounded factor model | Transparent breakdown that always sums to the total and stays within 0–100. |
| Tests | Vitest + fast-check | Native to Vite; fast-check supplies property-based testing. |

## Architecture

```mermaid
flowchart TD
  App[App.jsx state: conditions, selectedRouteId, view] --> Header
  App --> Dashboard
  App --> MapView
  App --> RoutePanel
  App --> WaterGuardian
  App --> AlertPanel
  App --> ConditionsEditor
  Hook[useWaterReports] --> Storage[lib/storage.js localStorage]
  Hook --> Water[lib/water.js deriveStationStatus]
  App --> Hook
  App --> Engine[lib/heatEngine.js]
  Data[data/demo.js routes, stations, seed reports] --> App
  Data --> Hook
  ErrorBoundary --> App
```

Desktop (≥1024 px): top header, a left column with Dashboard cards and the map as the centerpiece, a right column with tabs for Routes, Water and Alerts. Mobile (<768 px): one column with a bottom navigation bar switching between Map, Routes, Water and Alerts; the dashboard strip sits above the map.

## Components and Interfaces

### `lib/heatEngine.js`

```js
heatIndex(tempC, humidity) -> number            // °C
riskLevel(heatIndexC) -> 'Low'|'Moderate'|'High'|'Extreme'
isValidRoute(route) -> boolean
scoreRoute(route, conditions) -> { total, breakdown: {heat, sun, duration, distance}, exposureMin }
rankRoutes(routes, conditions) -> { scored: [{route, score|null, valid}], recommended, explanation }
scoreColor(total) -> hex
validateConditions({temp, humidity}) -> { ok, errors }
```

- **Heat index**: convert to °F. If the simple formula `0.5*(T+61+(T−68)*1.2+RH*0.094)` averaged with T is below 80 °F, use it; otherwise use the Rothfusz regression with the standard low-humidity and high-humidity adjustments. Convert back to °C.
- **Risk thresholds**: HI < 27 Low, < 32 Moderate, < 41 High, otherwise Extreme.
- **Route score** (each factor bounded, total = sum, so it is in 0–100):
  - `hf = clamp((HI − 20) / 30, 0, 1)`
  - `heat = 40 · hf`
  - `exposureMin = duration · (1 − shade/100)`; `sun = 35 · min(exposureMin / 40, 1)`
  - `duration = 15 · min(duration / 60, 1)`
  - `distance = 10 · min(distanceKm / 5, 1)`
  - `total = round1(heat + sun + duration + distance)`
- **Recommendation**: among valid routes, lowest total, tie → shorter duration. The explanation states the point difference, the shade difference and the sun-exposed minutes for each route.
- Validation ranges: temperature −10 to 55 °C, humidity 0 to 100 %.

### `lib/water.js`

```js
STALE_MIN = 120; DUPLICATE_MIN = 10
isDuplicate(report, reports, now) -> boolean
deriveStationStatus(stationId, reports, now) -> {
  status, lastReportedAt, stale, unverified, conflict, counts, reportCount
}
formatRelative(timestamp, now) -> string
```

Derivation: take reports for the station. If none, status Unknown. Split into fresh (age ≤ 120 min) and stale. If no fresh reports, status = most recent report's status with `stale: true`. Otherwise weight each fresh report `w = 1 − age/120` (min 0.05), sum weights by status, and pick the highest; ties go to the status of the most recent report, then a fixed order (Unavailable > Low > Available) to stay deterministic. `conflict` = more than one distinct fresh status. `unverified` = exactly one fresh report.

### `lib/storage.js`

`loadReports(seed)`, `saveReports(reports)`, `resetReports(seed)`, `getReporterId()`. Every access is wrapped in try/catch. Loaded data is validated (array of objects with string `stationId`, known `status`, finite `timestamp`); invalid data returns the seed.

### `hooks/useWaterReports.js`

Returns `{ reports, submitReport(stationId, status) -> {ok, reason}, reset() }`. Uses a 30-second ticking `now` so relative times and staleness refresh.

### UI components (`src/components`)

| Component | Responsibility |
|---|---|
| `Header` | Brand, SDG 11/13 chips, persistent "Demo data" pill, conditions edit button. |
| `ConditionsEditor` | Modal with validated temperature/humidity inputs and presets (Mild, Hot, Extreme). |
| `Dashboard` | Stat cards: temp, humidity, heat index + risk gauge, travel safety summary, water count. |
| `MapView` | MapContainer, OSM TileLayer with `tileerror` handler, route polylines, station `CircleMarker`s with popups, legend, custom controls (recenter, toggle water, zoom). |
| `MapFallback` | Overlay notice when tiles fail; links user to list views. |
| `RoutePanel` | Route comparison cards, factor breakdown bars, recommendation explanation, heuristic disclaimer. |
| `WaterGuardian` | Station list, status badges (unverified / stale / conflict), report form, reset button, duplicate notice. |
| `AlertPanel` | Severity banner, explanation of contributing inputs, recommendations, high-risk route + nearest available station, disclaimer. |
| `ErrorBoundary` | Catches render errors, shows a retry button. |
| `ui/*` | `Card`, `Badge`, `StatusDot`, `Toast`. |

Nearest Available station along a route: minimum haversine distance from the station to any route vertex, filtered to derived status Available.

## Data Models

```js
Route   = { id, name, tagline, distanceKm, durationMin, shadePct, path: [[lat,lng],...], features: [string] }
Station = { id, name, lat, lng, type }
Report  = { id, stationId, status: 'Available'|'Low'|'Unavailable', timestamp, reporterId }
Conditions = { temp, humidity }
```

Demo location: a university campus area (central coordinates near 28.545, 77.192, New Delhi), with two routes: "Direct Route" (shorter, 1.4 km, 18 min, 15 % shade) and "Shaded Route" (1.7 km, 22 min, 65 % shade), and six water stations. Seed reports are generated relative to load time so the demo shows fresh, unverified, conflicting and stale cases.

## Error Handling

- Invalid condition input: inline message, previous valid value retained.
- Invalid route data: route card shows "Unscorable" and is excluded from recommendation.
- Tile errors: after the first `tileerror`, show `MapFallback` overlay; lists remain usable.
- localStorage unavailable or corrupt: fall back to seed data in memory.
- Duplicate report: toast notice, no write.
- Render errors: `ErrorBoundary` with a "Try again" button.

## Correctness Properties

### Property 1: Condition validation matches ranges
For all numbers `t` and `h`, `validateConditions({temp: t, humidity: h}).ok` is true if and only if `−10 ≤ t ≤ 55` and `0 ≤ h ≤ 100`.
**Validates: Requirements 1.7**

### Property 2: Risk level is monotonic in heat index
For all heat indices `a ≤ b`, the rank of `riskLevel(a)` is less than or equal to the rank of `riskLevel(b)`.
**Validates: Requirements 3.2**

### Property 3: Route score is bounded and equals its breakdown
For all valid routes and valid conditions, `0 ≤ total ≤ 100` and `total` equals the rounded sum of the breakdown factors.
**Validates: Requirements 3.3, 3.8**

### Property 4: More shade never raises the score
For all valid routes, conditions and shade values `s1 ≤ s2`, the score with `s2` is less than or equal to the score with `s1`.
**Validates: Requirements 3.4**

### Property 5: Longer duration never lowers the score
For all valid routes, conditions and durations `d1 ≤ d2`, the score with `d2` is greater than or equal to the score with `d1`.
**Validates: Requirements 3.5**

### Property 6: Recommendation matches a reference model and skips invalid routes
For all lists of valid and invalid routes, the recommended route is valid, has the minimum score among valid routes, and has the shortest duration among routes tied at that score; if no route is valid, no route is recommended.
**Validates: Requirements 3.6, 3.10**

### Property 7: Report persistence round trip
For all arrays of valid reports, `saveReports` followed by `loadReports` returns an equal array.
**Validates: Requirements 4.2**

### Property 8: Invalid storage falls back to seed
For all strings that are not valid report-array JSON, `loadReports(seed)` returns the seed.
**Validates: Requirements 4.10**

### Property 9: Duplicates are detected
For all reports `r` and report lists containing `r`, a new report with the same station, status and reporter within 10 minutes of `r` is a duplicate, and one more than 10 minutes later is not a duplicate of `r`.
**Validates: Requirements 4.3**

### Property 10: Status derivation is order-independent and respects consensus
For all report lists, `deriveStationStatus` returns the same result for any permutation of the list; when all fresh reports share one status, that status is returned.
**Validates: Requirements 4.4**

### Property 11: Trust flags are consistent
For all report lists, `conflict` is true exactly when fresh reports contain more than one distinct status, `unverified` is true exactly when there is one fresh report, and `stale` is true exactly when reports exist and none are fresh.
**Validates: Requirements 4.5, 4.6, 4.7**

## Testing Strategy

- **Property tests**: Vitest + fast-check, `numRuns: 100` minimum, one test per property above, tagged `// Feature: heatshield-ai, Property N`.
- **Example tests**: heat index against NOAA reference points (e.g. 32 °C / 70 % ≈ 40 °C); no-reports → Unknown (4.8); `formatRelative` outputs (4.9); explanation text includes the score difference (3.7).
- **Smoke / manual**: `npm run build` and `npm run dev` start cleanly (6.5); visual check of theme and breakpoints (6.1, 6.2); click-through of every button, route selection, marker popup, water toggle, recenter, tile fallback by blocking the tile host (2.x, 6.3); UI labels and disclaimers (1.2, 3.9, 5.5, 6.4).
- UI rendering tests are not property-based; they are verified by manual click-through given the time budget.

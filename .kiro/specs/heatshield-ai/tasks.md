# Implementation Plan: HEATSHIELD AI

## Overview

Greenfield React + Vite build. Pure logic first, then UI shell, map, panels and final verification. Language: JavaScript.

## Tasks

- [x] 1. Scaffold the project
  - Create `package.json` (react, react-dom, leaflet, react-leaflet@4, lucide-react; dev: vite, @vitejs/plugin-react, tailwindcss@3, postcss, autoprefixer, vitest, fast-check)
  - Add `vite.config.js`, `tailwind.config.js` with navy/teal/cyan/amber/coral palette, `postcss.config.js`, `index.html` with Inter and Space Grotesk fonts, `src/main.jsx`, `src/index.css` with Leaflet CSS import
  - _Requirements: 6.1, 6.5_

- [x] 2. Demo data and heat engine
  - [x] 2.1 Create `src/data/demo.js` with two routes, six stations and time-relative seed reports
    - _Requirements: 2.2, 2.3, 4.1_
  - [x] 2.2 Implement `src/lib/heatEngine.js` (heatIndex, riskLevel, validateConditions, isValidRoute, scoreRoute, rankRoutes, scoreColor)
    - _Requirements: 1.7, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.10_
  - [ ]* 2.3 Write property test for condition validation
    - **Property 1: Condition validation matches ranges**
    - **Validates: Requirements 1.7**
  - [ ]* 2.4 Write property test for risk level monotonicity
    - **Property 2: Risk level is monotonic in heat index**
    - **Validates: Requirements 3.2**
  - [ ]* 2.5 Write property test for score bounds and breakdown
    - **Property 3: Route score is bounded and equals its breakdown**
    - **Validates: Requirements 3.3, 3.8**
  - [ ]* 2.6 Write property test for shade monotonicity
    - **Property 4: More shade never raises the score**
    - **Validates: Requirements 3.4**
  - [ ]* 2.7 Write property test for duration monotonicity
    - **Property 5: Longer duration never lowers the score**
    - **Validates: Requirements 3.5**
  - [ ]* 2.8 Write property test for recommendation reference model
    - **Property 6: Recommendation matches a reference model and skips invalid routes**
    - **Validates: Requirements 3.6, 3.10**
  - [ ]* 2.9 Write example tests for heat index reference values and explanation text
    - _Requirements: 3.1, 3.7_

- [x] 3. Water logic and persistence
  - [x] 3.1 Implement `src/lib/water.js` (isDuplicate, deriveStationStatus, formatRelative, nearestAvailableStation)
    - _Requirements: 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 5.4_
  - [x] 3.2 Implement `src/lib/storage.js` with validation and seed fallback
    - _Requirements: 4.2, 4.10, 4.11_
  - [x] 3.3 Implement `src/hooks/useWaterReports.js` with submit, reset and a ticking clock
    - _Requirements: 4.2, 4.3, 4.11_
  - [ ]* 3.4 Write property test for persistence round trip
    - **Property 7: Report persistence round trip**
    - **Validates: Requirements 4.2**
  - [ ]* 3.5 Write property test for invalid storage fallback
    - **Property 8: Invalid storage falls back to seed**
    - **Validates: Requirements 4.10**
  - [ ]* 3.6 Write property test for duplicate detection
    - **Property 9: Duplicates are detected**
    - **Validates: Requirements 4.3**
  - [ ]* 3.7 Write property test for order-independent derivation
    - **Property 10: Status derivation is order-independent and respects consensus**
    - **Validates: Requirements 4.4**
  - [ ]* 3.8 Write property test for trust flags
    - **Property 11: Trust flags are consistent**
    - **Validates: Requirements 4.5, 4.6, 4.7**
  - [ ]* 3.9 Write example tests for Unknown status and relative time formatting
    - _Requirements: 4.8, 4.9_

- [x] 4. Checkpoint: run `npx vitest --run`; all logic tests pass

- [x] 5. App shell and shared UI
  - [x] 5.1 Create `ui/Card`, `ui/Badge`, `ui/StatusDot`, `ui/Toast` and `ErrorBoundary`
    - _Requirements: 6.1, 6.6_
  - [x] 5.2 Create `Header` with SDG chips, Demo data pill and conditions button; `ConditionsEditor` modal with validation and presets
    - _Requirements: 1.6, 1.7, 6.4_
  - [x] 5.3 Create `App.jsx` layout with desktop columns, right-side tabs and mobile bottom navigation
    - _Requirements: 6.2, 6.3_

- [x] 6. Dashboard and map
  - [x] 6.1 Create `Dashboard` stat cards, risk gauge, travel safety summary and water count
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_
  - [x] 6.2 Create `MapView` with OSM tiles, colored route polylines, station markers with popups, route selection with fitBounds
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_
  - [x] 6.3 Add map legend, recenter / water toggle / zoom controls, and `MapFallback` on tile error
    - _Requirements: 2.6, 2.7, 2.8_

- [x] 7. Panels
  - [x] 7.1 Create `RoutePanel` with comparison cards, factor breakdown bars, explanation, unscorable state and heuristic disclaimer
    - _Requirements: 1.5, 3.7, 3.8, 3.9, 3.10_
  - [x] 7.2 Create `WaterGuardian` with station list, trust badges, report form, duplicate toast and reset
    - _Requirements: 4.1, 4.2, 4.3, 4.5, 4.6, 4.7, 4.8, 4.9, 4.11_
  - [x] 7.3 Create `AlertPanel` with severity banner, contributing inputs, recommendations, high-risk route and station suggestion, and disclaimer
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 8. Final verification
  - [x] 8.1 Run `npm run build` and `npx vitest --run`; fix all errors
    - _Requirements: 6.5_
  - [x] 8.2 Manual click-through of every button, breakpoints and tile fallback
    - _Requirements: 2.8, 6.2, 6.3_

## Notes

- Tasks marked `*` are optional tests that can be skipped for a faster MVP.
- Each property test runs at least 100 fast-check iterations.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.2", "3.1", "3.2"] },
    { "id": 2, "tasks": ["2.3", "2.4", "2.5", "2.6", "2.7", "2.8", "2.9", "3.3", "3.4", "3.5", "3.6", "3.7", "3.8", "3.9"] },
    { "id": 3, "tasks": ["4"] },
    { "id": 4, "tasks": ["5.1"] },
    { "id": 5, "tasks": ["5.2", "6.1", "6.2", "7.1", "7.2", "7.3"] },
    { "id": 6, "tasks": ["5.3", "6.3"] },
    { "id": 7, "tasks": ["8.1"] },
    { "id": 8, "tasks": ["8.2"] }
  ]
}
```

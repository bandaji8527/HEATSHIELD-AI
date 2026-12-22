# Requirements Document

## Introduction

HEATSHIELD AI is a client-only web application (React, Vite, Tailwind CSS, Leaflet with OpenStreetMap) that helps pedestrians on a city or campus choose walking routes with lower estimated heat exposure instead of the shortest route. It supports UN SDG 11 (Sustainable Cities) and SDG 13 (Climate Action). All weather, shade and route values are demo inputs, and every score is a transparent heuristic estimate. The product makes no medical claims. Water station reports are crowd-sourced demo data persisted in the browser.

## Glossary

- **HeatShield_App**: The complete single-page web application.
- **Dashboard**: The summary view showing conditions, heat risk, travel safety, water station count and route overview.
- **Map_View**: The Leaflet map component that renders OpenStreetMap tiles, routes, water station markers, controls and a legend.
- **Heat_Engine**: The set of pure JavaScript functions that compute heat index, heat risk level and route heat exposure scores.
- **Water_Guardian**: The module that displays water stations, accepts status reports and derives each station's displayed status.
- **Alert_Panel**: The component that shows contextual heat warnings, recommendations and risk explanations.
- **Conditions**: The current temperature (°C) and relative humidity (%) used for scoring; demo values that the user can edit.
- **Demo_Route**: A predefined walking route with a polyline, distance (km), estimated duration (minutes) and estimated shade coverage (0–100 %).
- **Route_Score**: A heat exposure score from 0 (lowest exposure) to 100 (highest exposure) computed by the Heat_Engine for one Demo_Route.
- **Heat_Risk_Level**: One of Low, Moderate, High or Extreme, derived from the heat index.
- **Water_Station**: A drinking water point with an id, name, coordinates and a derived status.
- **Station_Status**: One of Available, Low, Unavailable or Unknown.
- **Water_Report**: A user submission containing station id, reported status, timestamp and a reporter id stored locally.
- **Stale_Report**: A Water_Report older than 120 minutes.
- **Duplicate_Report**: A Water_Report with the same station id, status and reporter id as another report submitted within the previous 10 minutes.
- **Conflict**: A state in which non-stale reports for one Water_Station disagree on status.
- **Local_Storage**: The browser localStorage used to persist Water_Reports and user preferences.

## Requirements

### Requirement 1: Dashboard summary

**User Story:** As a pedestrian, I want a summary of current heat conditions and route safety, so that I can decide quickly whether and how to walk.

#### Acceptance Criteria

1. THE Dashboard SHALL display the current temperature, relative humidity, computed heat index and Heat_Risk_Level.
2. THE Dashboard SHALL label temperature and humidity values as demo data.
3. THE Dashboard SHALL display the count of Water_Stations whose derived Station_Status is Available, out of the total Water_Station count.
4. THE Dashboard SHALL display a travel safety summary naming the recommended Demo_Route and its Route_Score.
5. THE Dashboard SHALL display a route overview listing each Demo_Route with distance, duration, shade coverage and Route_Score.
6. WHEN the user edits temperature or humidity, THE Dashboard SHALL recompute and display all derived values without a page reload.
7. IF the user enters a temperature outside −10 to 55 °C or humidity outside 0 to 100 %, THEN THE HeatShield_App SHALL reject the value, keep the previous valid value and show a validation message.

### Requirement 2: Interactive map

**User Story:** As a pedestrian, I want to see routes and water stations on a map, so that I can visually plan a cooler walk.

#### Acceptance Criteria

1. THE Map_View SHALL render OpenStreetMap tiles with attribution.
2. THE Map_View SHALL render each Demo_Route as a polyline colored by its Route_Score.
3. THE Map_View SHALL render a marker for each Water_Station colored by its derived Station_Status.
4. WHEN the user selects a Demo_Route in the map or route list, THE Map_View SHALL highlight that route and fit the map bounds to it.
5. WHEN the user clicks a Water_Station marker, THE Map_View SHALL show a popup with the station name, Station_Status and last reported time.
6. THE Map_View SHALL display a legend explaining route colors and station marker colors.
7. THE Map_View SHALL provide controls to zoom, recenter on all routes and toggle water station markers.
8. IF map tiles fail to load, THEN THE Map_View SHALL display a fallback notice and keep route and station information available in list form.

### Requirement 3: Heat intelligence engine

**User Story:** As a pedestrian, I want transparent route scoring, so that I understand why a route is recommended.

#### Acceptance Criteria

1. THE Heat_Engine SHALL compute the heat index from temperature and relative humidity using the NOAA Rothfusz regression with the simple formula below 26.7 °C.
2. THE Heat_Engine SHALL map heat index to Heat_Risk_Level using thresholds below 27 °C Low, 27–32 °C Moderate, 32–41 °C High and 41 °C or above Extreme.
3. THE Heat_Engine SHALL compute a Route_Score from heat index, shade coverage, distance and duration, clamped to the range 0–100.
4. WHEN shade coverage increases and all other inputs stay the same, THE Heat_Engine SHALL return a Route_Score that is less than or equal to the previous Route_Score.
5. WHEN duration increases and all other inputs stay the same, THE Heat_Engine SHALL return a Route_Score that is greater than or equal to the previous Route_Score.
6. THE Heat_Engine SHALL recommend the Demo_Route with the lowest Route_Score and, on a tie, the shorter duration.
7. THE Heat_Engine SHALL produce a plain-language explanation that states the score difference and the contributing factors for the recommendation.
8. THE HeatShield_App SHALL display a per-factor score breakdown for each Demo_Route.
9. THE HeatShield_App SHALL label every Route_Score as a heuristic estimate and not a medical assessment.
10. IF a Demo_Route has missing or non-numeric distance, duration or shade values, THEN THE Heat_Engine SHALL exclude that route from recommendation and the HeatShield_App SHALL mark it as unscorable.

### Requirement 4: Water Guardian

**User Story:** As a pedestrian, I want trustworthy information about water stations, so that I can plan where to refill.

#### Acceptance Criteria

1. THE Water_Guardian SHALL list each Water_Station with its derived Station_Status and last reported time.
2. WHEN the user submits a Water_Report for a Water_Station, THE Water_Guardian SHALL store the report in Local_Storage and update the derived Station_Status.
3. IF a submitted Water_Report is a Duplicate_Report, THEN THE Water_Guardian SHALL not store it and SHALL show a duplicate notice.
4. THE Water_Guardian SHALL derive Station_Status from the most recent non-stale report weighted by agreement across non-stale reports.
5. WHILE a Water_Station has a Conflict, THE Water_Guardian SHALL show a conflicting-reports badge with the count of each reported status.
6. WHILE a Water_Station has only one non-stale report, THE Water_Guardian SHALL mark its status as unverified.
7. WHILE all reports for a Water_Station are Stale_Reports, THE Water_Guardian SHALL show the last known status as stale.
8. IF a Water_Station has no reports, THEN THE Water_Guardian SHALL show Station_Status Unknown.
9. THE Water_Guardian SHALL display last reported times in relative form such as "12 min ago".
10. IF Local_Storage is unavailable or contains invalid data, THEN THE Water_Guardian SHALL fall back to the seeded demo reports and continue operating.
11. THE Water_Guardian SHALL provide a control to reset reports to the seeded demo data.

### Requirement 5: Heat alerts

**User Story:** As a pedestrian, I want contextual heat warnings and recommendations, so that I can take reasonable precautions.

#### Acceptance Criteria

1. THE Alert_Panel SHALL display a warning whose severity matches the current Heat_Risk_Level.
2. THE Alert_Panel SHALL display general precautionary recommendations appropriate to the Heat_Risk_Level, such as hydration, shade and timing.
3. THE Alert_Panel SHALL explain which inputs raised the Heat_Risk_Level.
4. WHILE the Heat_Risk_Level is High or Extreme, THE Alert_Panel SHALL recommend the lowest-scoring Demo_Route and the nearest Available Water_Station along it.
5. THE Alert_Panel SHALL display a disclaimer that guidance is general information and not medical advice.

### Requirement 6: Design, responsiveness and reliability

**User Story:** As a hackathon judge, I want a polished, working product, so that the concept is credible.

#### Acceptance Criteria

1. THE HeatShield_App SHALL use a dark navy theme with teal and cyan accents and amber or coral heat warnings.
2. THE HeatShield_App SHALL provide a multi-column layout at widths of 1024 px or more and a single-column layout with bottom navigation below 768 px.
3. THE HeatShield_App SHALL make every visible button perform an action.
4. THE HeatShield_App SHALL show a persistent "Demo data" indicator.
5. WHEN the user runs `npm install` followed by `npm run dev`, THE HeatShield_App SHALL start without errors.
6. IF a component throws a rendering error, THEN THE HeatShield_App SHALL show a recoverable error message instead of a blank screen.

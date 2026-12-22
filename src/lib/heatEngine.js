// HeatShield AI heat intelligence engine.
// Pure functions only: no React, no DOM, no storage access.
// Route scores are heuristic estimates, not medical assessments.

export const TEMP_MIN = -10
export const TEMP_MAX = 55
export const HUMIDITY_MIN = 0
export const HUMIDITY_MAX = 100

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const round1 = (v) => Math.round(v * 10) / 10
const isFiniteNumber = (v) => typeof v === 'number' && Number.isFinite(v)
const fmt = (v) => round1(v).toFixed(1)

/**
 * Heat index (°C) from air temperature (°C) and relative humidity (%),
 * using the NOAA algorithm: simple formula when its average with T is
 * below 80 °F, otherwise the Rothfusz regression with adjustments.
 */
export function heatIndex(tempC, humidity) {
  const T = (tempC * 9) / 5 + 32
  const RH = humidity
  const simple = 0.5 * (T + 61 + (T - 68) * 1.2 + RH * 0.094)
  let hiF
  if ((simple + T) / 2 < 80) {
    hiF = simple
  } else {
    hiF =
      -42.379 +
      2.04901523 * T +
      10.14333127 * RH -
      0.22475541 * T * RH -
      0.00683783 * T * T -
      0.05481717 * RH * RH +
      0.00122874 * T * T * RH +
      0.00085282 * T * RH * RH -
      0.00000199 * T * T * RH * RH
    if (RH < 13 && T >= 80 && T <= 112) {
      hiF -= ((13 - RH) / 4) * Math.sqrt((17 - Math.abs(T - 95)) / 17)
    } else if (RH > 85 && T >= 80 && T <= 87) {
      hiF += ((RH - 85) / 10) * ((87 - T) / 5)
    }
  }
  return round1(((hiF - 32) * 5) / 9)
}

export const RISK_LEVELS = ['Low', 'Moderate', 'High', 'Extreme']

export function riskLevel(hiC) {
  if (hiC < 27) return 'Low'
  if (hiC < 32) return 'Moderate'
  if (hiC < 41) return 'High'
  return 'Extreme'
}

export function riskRank(level) {
  return RISK_LEVELS.indexOf(level)
}

export const RISK_META = {
  Low: {
    label: 'Low',
    color: '#2dd4bf',
    tone: 'teal',
    summary: 'Heat stress is unlikely for most people. Stay hydrated as usual.',
  },
  Moderate: {
    label: 'Moderate',
    color: '#fbbf24',
    tone: 'amber',
    summary: 'Fatigue is possible with prolonged exposure or activity.',
  },
  High: {
    label: 'High',
    color: '#fb923c',
    tone: 'orange',
    summary: 'Heat cramps and heat exhaustion are likely with prolonged exposure.',
  },
  Extreme: {
    label: 'Extreme',
    color: '#f87171',
    tone: 'coral',
    summary: 'Heat stroke is highly likely with continued exposure. Avoid outdoor activity.',
  },
}

/** Validate user-entered conditions. */
export function validateConditions({ temp, humidity } = {}) {
  const errors = {}
  if (!isFiniteNumber(temp)) {
    errors.temp = 'Temperature must be a number.'
  } else if (temp < TEMP_MIN || temp > TEMP_MAX) {
    errors.temp = `Temperature must be between ${TEMP_MIN} and ${TEMP_MAX} °C.`
  }
  if (!isFiniteNumber(humidity)) {
    errors.humidity = 'Humidity must be a number.'
  } else if (humidity < HUMIDITY_MIN || humidity > HUMIDITY_MAX) {
    errors.humidity = `Humidity must be between ${HUMIDITY_MIN} and ${HUMIDITY_MAX} %.`
  }
  return { ok: Object.keys(errors).length === 0, errors }
}

export function isValidRoute(route) {
  if (!route || typeof route !== 'object') return false
  const { distanceKm, durationMin, shadePct } = route
  return (
    isFiniteNumber(distanceKm) &&
    distanceKm > 0 &&
    isFiniteNumber(durationMin) &&
    durationMin > 0 &&
    isFiniteNumber(shadePct) &&
    shadePct >= 0 &&
    shadePct <= 100
  )
}

export const FACTOR_META = {
  heat: {
    label: 'Heat index',
    max: 40,
    description: 'How hot it feels outside, scaled from 20 °C (0 pts) to 50 °C (40 pts).',
  },
  sun: {
    label: 'Sun exposure',
    max: 35,
    description: 'Minutes walked without shade, up to 40 minutes for full points.',
  },
  duration: {
    label: 'Duration',
    max: 15,
    description: 'Total time outdoors, up to 60 minutes for full points.',
  },
  distance: {
    label: 'Distance',
    max: 10,
    description: 'Walking distance and effort, up to 5 km for full points.',
  },
}

/**
 * Heuristic heat exposure score (0–100, higher = more exposure).
 * Returns null for invalid routes.
 */
export function scoreRoute(route, conditions) {
  if (!isValidRoute(route)) return null
  const hi = heatIndex(conditions.temp, conditions.humidity)
  const hf = clamp((hi - 20) / 30, 0, 1)
  const exposureMin = route.durationMin * (1 - route.shadePct / 100)
  const breakdown = {
    heat: round1(40 * hf),
    sun: round1(35 * Math.min(exposureMin / 40, 1)),
    duration: round1(15 * Math.min(route.durationMin / 60, 1)),
    distance: round1(10 * Math.min(route.distanceKm / 5, 1)),
  }
  const sum = breakdown.heat + breakdown.sun + breakdown.duration + breakdown.distance
  return {
    total: clamp(round1(sum), 0, 100),
    breakdown,
    exposureMin: round1(exposureMin),
  }
}

const routeName = (route) => (route && route.name) || 'Unnamed route'

function compareScored(a, b) {
  if (a.score.total !== b.score.total) return a.score.total - b.score.total
  return a.route.durationMin - b.route.durationMin
}

/** Score all routes and pick the one with the lowest heuristic score. */
export function rankRoutes(routes, conditions) {
  const scored = (routes || []).map((route) => {
    const valid = isValidRoute(route)
    return { route, valid, score: valid ? scoreRoute(route, conditions) : null }
  })
  const ranked = scored.filter((s) => s.valid).sort(compareScored)
  const invalidCount = scored.length - ranked.length
  const unscorableNote =
    invalidCount > 0
      ? ` ${invalidCount} route${invalidCount === 1 ? ' was' : 's were'} excluded because of missing or invalid data.`
      : ''
  const disclaimer = ' This is a heuristic estimate, not a medical assessment.'

  if (ranked.length === 0) {
    return {
      scored,
      recommended: null,
      explanation:
        'No route could be scored because distance, duration or shade data is missing or invalid.' +
        disclaimer,
      comparison: null,
    }
  }

  const best = ranked[0]
  if (ranked.length === 1) {
    return {
      scored,
      recommended: best.route,
      explanation:
        `${routeName(best.route)} is the only route that could be scored, with an estimated heat exposure score of ${fmt(best.score.total)}. ` +
        `It has ${best.route.shadePct}% shade and about ${fmt(best.score.exposureMin)} minutes of sun-exposed walking.` +
        unscorableNote +
        disclaimer,
      comparison: null,
    }
  }

  const other = ranked[1]
  const scoreDiff = round1(other.score.total - best.score.total)
  const shadeDiff = round1(best.route.shadePct - other.route.shadePct)
  const durationDiff = round1(best.route.durationMin - other.route.durationMin)
  const distanceDiff = round1(best.route.distanceKm - other.route.distanceKm)

  let text
  if (scoreDiff === 0) {
    text = `${routeName(best.route)} is recommended: it ties with ${routeName(other.route)} on estimated heat exposure score (${fmt(best.score.total)}) and is the shorter walk in time.`
  } else {
    text = `${routeName(best.route)} is recommended: its estimated heat exposure score is ${fmt(scoreDiff)} points lower than ${routeName(other.route)}.`
  }

  const sunPart = `sun-exposed walking from ${fmt(other.score.exposureMin)} to ${fmt(best.score.exposureMin)} minutes`
  if (shadeDiff > 0) {
    text += ` It has ${fmt(shadeDiff).replace(/\.0$/, '')} percentage points more shade (${best.route.shadePct}% vs ${other.route.shadePct}%), cutting ${sunPart}`
  } else if (shadeDiff < 0) {
    text += ` Despite ${fmt(-shadeDiff).replace(/\.0$/, '')} percentage points less shade (${best.route.shadePct}% vs ${other.route.shadePct}%), it changes ${sunPart}`
  } else {
    text += ` Both routes have ${best.route.shadePct}% shade, and it changes ${sunPart}`
  }

  const mins = (v) => `${fmt(Math.abs(v)).replace(/\.0$/, '')} min`
  if (durationDiff > 0) text += `, despite being ${mins(durationDiff)} longer.`
  else if (durationDiff < 0) text += `, and it is ${mins(durationDiff)} shorter.`
  else text += '.'

  return {
    scored,
    recommended: best.route,
    explanation: text + unscorableNote + disclaimer,
    comparison: {
      against: other.route,
      scoreDiff,
      shadeDiff,
      durationDiff,
      distanceDiff,
      exposureMin: { recommended: best.score.exposureMin, other: other.score.exposureMin },
    },
  }
}

export function scoreColor(total) {
  if (total < 35) return '#2dd4bf'
  if (total < 60) return '#fbbf24'
  if (total < 75) return '#fb923c'
  return '#f87171'
}

export function scoreLabel(total) {
  if (total < 35) return 'Low exposure'
  if (total < 60) return 'Moderate exposure'
  if (total < 75) return 'High exposure'
  return 'Very high exposure'
}

/** Plain-language reasons the current conditions raise heat risk. */
export function riskFactors(conditions) {
  const { temp, humidity } = conditions || {}
  if (!validateConditions({ temp, humidity }).ok) return []
  const hi = heatIndex(temp, humidity)
  const out = []
  if (temp >= 35) out.push(`Air temperature of ${temp} °C is very high on its own.`)
  else if (temp >= 30) out.push(`Air temperature of ${temp} °C is warm enough to cause fatigue with activity.`)
  if (humidity >= 60) out.push(`Humidity of ${humidity}% slows sweat evaporation and raises perceived heat.`)
  const gap = round1(hi - temp)
  if (gap >= 1) out.push(`The heat index is ${fmt(gap)} °C above the air temperature, so it feels hotter than it is.`)
  if (riskRank(riskLevel(hi)) >= riskRank('High')) {
    out.push(`A heat index of ${fmt(hi)} °C falls in the ${riskLevel(hi)} risk band.`)
  }
  if (out.length === 0) out.push('Current temperature and humidity do not add notable heat risk.')
  return out
}

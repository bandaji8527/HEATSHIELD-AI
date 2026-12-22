import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import { heatIndex, validateConditions, scoreRoute, rankRoutes, isValidRoute } from './heatEngine.js'
import { isDuplicate, deriveStationStatus, STALE_MIN, REPORT_STATUSES } from './water.js'
import { createSeedReports, STATIONS } from '../data/demo.js'

const RUNS = { numRuns: 100 }
const MIN = 60 * 1000
const NOW = 1_700_000_000_000

const conditionsArb = fc.record({
  temp: fc.double({ min: -10, max: 55, noNaN: true }),
  humidity: fc.double({ min: 0, max: 100, noNaN: true }),
})
const routeArb = fc.record({
  name: fc.string({ maxLength: 5 }),
  distanceKm: fc.double({ min: 0.1, max: 10, noNaN: true }),
  durationMin: fc.integer({ min: 1, max: 120 }),
  shadePct: fc.integer({ min: 0, max: 100 }),
})
const invalidRouteArb = fc.oneof(
  routeArb.map((r) => ({ ...r, distanceKm: 0 })),
  routeArb.map((r) => ({ ...r, durationMin: -5 })),
  routeArb.map((r) => ({ ...r, shadePct: 150 })),
  routeArb.map((r) => ({ ...r, durationMin: undefined })),
)
const reportsArb = fc
  .array(
    fc.record({
      stationId: fc.constantFrom('a', 'b'),
      status: fc.constantFrom(...REPORT_STATUSES),
      minutesAgo: fc.integer({ min: 0, max: 300 }),
      reporterId: fc.constantFrom('u1', 'u2', 'u3'),
    }),
    { maxLength: 8 },
  )
  .map((rs) => rs.map((r, i) => ({ id: `r${i}`, stationId: r.stationId, status: r.status, reporterId: r.reporterId, timestamp: NOW - r.minutesAgo * MIN })))

describe('heat engine', () => {
  it('heatIndex(32, 70) is about 40–41 °C', () => {
    const hi = heatIndex(32, 70)
    expect(hi).toBeGreaterThanOrEqual(40)
    expect(hi).toBeLessThanOrEqual(41)
  })

  // **Validates: Requirements 1.7** (Property 1)
  it('validateConditions accepts exactly the allowed ranges', () => {
    fc.assert(
      fc.property(fc.double({ min: -50, max: 100, noNaN: true }), fc.double({ min: -50, max: 150, noNaN: true }), (t, h) => {
        const expected = t >= -10 && t <= 55 && h >= 0 && h <= 100
        expect(validateConditions({ temp: t, humidity: h }).ok).toBe(expected)
      }),
      RUNS,
    )
  })

  // **Validates: Requirements 3.3, 3.8** (Property 3)
  it('score is bounded 0–100 and equals rounded breakdown sum', () => {
    fc.assert(
      fc.property(routeArb, conditionsArb, (route, c) => {
        const s = scoreRoute(route, c)
        expect(s.total).toBeGreaterThanOrEqual(0)
        expect(s.total).toBeLessThanOrEqual(100)
        const b = s.breakdown
        expect(s.total).toBeCloseTo(Math.round((b.heat + b.sun + b.duration + b.distance) * 10) / 10, 6)
      }),
      RUNS,
    )
  })

  // **Validates: Requirements 3.4** (Property 4)
  it('more shade never raises the score', () => {
    fc.assert(
      fc.property(routeArb, conditionsArb, fc.integer({ min: 0, max: 100 }), fc.integer({ min: 0, max: 100 }), (route, c, a, b) => {
        const [s1, s2] = a <= b ? [a, b] : [b, a]
        expect(scoreRoute({ ...route, shadePct: s2 }, c).total).toBeLessThanOrEqual(scoreRoute({ ...route, shadePct: s1 }, c).total)
      }),
      RUNS,
    )
  })

  // **Validates: Requirements 3.6, 3.10** (Property 6)
  it('recommends the min-score valid route, ties go to shorter duration', () => {
    fc.assert(
      fc.property(fc.array(fc.oneof(routeArb, invalidRouteArb), { maxLength: 6 }), conditionsArb, (routes, c) => {
        const { recommended } = rankRoutes(routes, c)
        const valid = routes.filter(isValidRoute)
        if (valid.length === 0) {
          expect(recommended).toBeNull()
          return
        }
        expect(isValidRoute(recommended)).toBe(true)
        const minScore = Math.min(...valid.map((r) => scoreRoute(r, c).total))
        expect(scoreRoute(recommended, c).total).toBe(minScore)
        const tied = valid.filter((r) => scoreRoute(r, c).total === minScore)
        expect(recommended.durationMin).toBe(Math.min(...tied.map((r) => r.durationMin)))
      }),
      RUNS,
    )
  })
})

describe('water guardian', () => {
  // **Validates: Requirements 4.3** (Property 9)
  it('detects duplicates within 10 minutes and not beyond', () => {
    const base = { stationId: 'a', status: 'Low', reporterId: 'u1', timestamp: NOW }
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 10 * MIN }), fc.integer({ min: 10 * MIN + 1, max: 500 * MIN }), (near, far) => {
        expect(isDuplicate({ ...base, timestamp: NOW + near }, [base])).toBe(true)
        expect(isDuplicate({ ...base, timestamp: NOW + far }, [base])).toBe(false)
      }),
      RUNS,
    )
  })

  // **Validates: Requirements 4.4** (Property 10)
  it('status derivation is order-independent and respects consensus', () => {
    fc.assert(
      fc.property(reportsArb, fc.array(fc.double({ min: 0, max: 1, noNaN: true }), { minLength: 8, maxLength: 8 }), (reports, keys) => {
        const shuffled = reports.map((r, i) => [keys[i], r]).sort((x, y) => x[0] - y[0]).map((p) => p[1])
        const d = deriveStationStatus('a', reports, NOW)
        expect(deriveStationStatus('a', shuffled, NOW)).toEqual(d)
        const fresh = reports.filter((r) => r.stationId === 'a' && NOW - r.timestamp <= STALE_MIN * MIN)
        const distinct = new Set(fresh.map((r) => r.status))
        if (distinct.size === 1) expect(d.status).toBe([...distinct][0])
      }),
      RUNS,
    )
  })

  // **Validates: Requirements 4.5, 4.6, 4.7** (Property 11)
  it('trust flags are consistent', () => {
    fc.assert(
      fc.property(reportsArb, (reports) => {
        const mine = reports.filter((r) => r.stationId === 'a')
        const fresh = mine.filter((r) => NOW - r.timestamp <= STALE_MIN * MIN)
        const d = deriveStationStatus('a', reports, NOW)
        expect(d.conflict).toBe(new Set(fresh.map((r) => r.status)).size > 1)
        expect(d.unverified).toBe(fresh.length === 1)
        expect(d.stale).toBe(mine.length > 0 && fresh.length === 0)
      }),
      RUNS,
    )
  })

  it('no reports gives Unknown', () => {
    expect(deriveStationStatus('a', [], NOW).status).toBe('Unknown')
  })

  it('demo seed produces the expected statuses', () => {
    const seed = createSeedReports(NOW)
    const get = (id) => deriveStationStatus(id, seed, NOW)
    expect(STATIONS).toHaveLength(6)
    const avenue = get('st-avenue-fountain')
    expect(avenue).toMatchObject({ status: 'Available', stale: false, unverified: false, conflict: false })
    expect(get('st-sports-kiosk').status).toBe('Unknown')
    expect(get('st-canteen-cooler').stale).toBe(true)
    expect(get('st-walkway-kiosk').conflict).toBe(true)
    expect(get('st-library-atrium').unverified).toBe(true)
    expect(get('st-hostel-cooler')).toMatchObject({ status: 'Low', conflict: false })
  })
})

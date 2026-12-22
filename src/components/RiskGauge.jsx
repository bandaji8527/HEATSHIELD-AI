import { RISK_META } from '../lib/heatEngine';

const SCALE_MIN = 20;
const SCALE_MAX = 50;
const CX = 50;
const CY = 50;
const R = 40;
const ARC = `M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`;

/**
 * Compact semicircle gauge for heat index on a 20–50 °C scale.
 * Arc and needle use the RISK_META color for the given level.
 */
export default function RiskGauge({ value, level, size = 96 }) {
  const meta = RISK_META[level] || RISK_META.Low;
  const num = Number.isFinite(value) ? value : SCALE_MIN;
  const f = Math.min(1, Math.max(0, (num - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)));
  const angle = Math.PI * (1 - f);
  const nx = CX + (R - 10) * Math.cos(angle);
  const ny = CY - (R - 10) * Math.sin(angle);

  return (
    <svg
      viewBox="0 0 100 58"
      width={size}
      height={(size * 58) / 100}
      role="img"
      aria-label={`Heat index gauge: ${Number.isFinite(value) ? value.toFixed(1) : '–'} °C, ${meta.label} risk`}
      className="shrink-0 overflow-visible"
    >
      <path d={ARC} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" strokeLinecap="round" />
      <path
        d={ARC}
        fill="none"
        stroke={meta.color}
        strokeWidth="8"
        strokeLinecap="round"
        pathLength="100"
        strokeDasharray={`${f * 100} 100`}
        style={{
          transition: 'stroke-dasharray 0.6s ease-out, stroke 0.3s',
          filter: `drop-shadow(0 0 4px ${meta.color}80)`,
        }}
      />
      <line
        x1={CX}
        y1={CY}
        x2={nx}
        y2={ny}
        stroke={meta.color}
        strokeWidth="2.5"
        strokeLinecap="round"
        style={{ transition: 'all 0.6s ease-out' }}
      />
      <circle cx={CX} cy={CY} r="4" fill={meta.color} />
      <circle cx={CX} cy={CY} r="1.6" fill="#050b1a" />
      <text x={CX - R} y={CY + 8} textAnchor="middle" fontSize="6.5" fill="#64748b">
        {SCALE_MIN}
      </text>
      <text x={CX + R} y={CY + 8} textAnchor="middle" fontSize="6.5" fill="#64748b">
        {SCALE_MAX}
      </text>
    </svg>
  );
}

import { useEffect, useId, useRef, useState } from 'react';
import { Droplets, Info, RotateCcw, SlidersHorizontal, Thermometer, X } from 'lucide-react';
import StatusDot from './ui/StatusDot.jsx';
import {
  HUMIDITY_MAX,
  HUMIDITY_MIN,
  RISK_META,
  TEMP_MAX,
  TEMP_MIN,
  heatIndex,
  riskLevel,
  validateConditions,
} from '../lib/heatEngine.js';
import { CONDITION_PRESETS, DEFAULT_CONDITIONS } from '../data/demo.js';

/** Parse a text input value; empty or non-numeric text becomes NaN so validation rejects it. */
const parse = (s) => (typeof s === 'string' && s.trim() !== '' ? Number(s) : NaN);
const toDraft = (c) => ({
  temp: String(c?.temp ?? DEFAULT_CONDITIONS.temp),
  humidity: String(c?.humidity ?? DEFAULT_CONDITIONS.humidity),
});
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function Field({ id, label, icon: Icon, unit, min, max, step, value, sliderValue, error, onChange, inputRef }) {
  const errId = `${id}-error`;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium text-slate-200">
          <Icon className="h-4 w-4 text-teal-300" aria-hidden="true" />
          {label}
        </label>
        <div className="flex items-center gap-1.5">
          <input
            ref={inputRef}
            id={id}
            type="number"
            inputMode="decimal"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errId : undefined}
            className={`w-24 rounded-lg border bg-navy-900 px-2.5 py-1.5 text-right text-sm font-semibold tabular-nums text-slate-100 outline-none transition-colors focus:border-teal-400 ${
              error ? 'border-coral-400/70' : 'border-white/10'
            }`}
          />
          <span className="w-6 text-xs text-slate-400">{unit}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={sliderValue}
        onChange={(e) => onChange(e.target.value)}
        aria-label={`${label} slider`}
        className="w-full accent-teal-400"
      />
      <div className="mt-1 flex justify-between text-[10px] text-slate-500">
        <span>
          {min} {unit}
        </span>
        <span>
          {max} {unit}
        </span>
      </div>
      {error && (
        <p id={errId} role="alert" className="mt-1.5 text-xs text-coral-300">
          {error}
        </p>
      )}
    </div>
  );
}

export default function ConditionsEditor({ open, conditions, onClose, onApply }) {
  const [draft, setDraft] = useState(() => toDraft(conditions));
  const firstInputRef = useRef(null);
  const titleId = useId();
  const tempId = useId();
  const humId = useId();

  // Reset the draft each time the dialog opens and focus the first input.
  useEffect(() => {
    if (!open) return undefined;
    setDraft(toDraft(conditions));
    const t = setTimeout(() => firstInputRef.current?.focus(), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const parsed = { temp: parse(draft.temp), humidity: parse(draft.humidity) };
  const { ok, errors } = validateConditions(parsed);
  const previewHi = ok ? heatIndex(parsed.temp, parsed.humidity) : null;
  const previewLevel = ok ? riskLevel(previewHi) : null;
  const meta = previewLevel ? RISK_META[previewLevel] : null;

  const sliderTemp = Number.isFinite(parsed.temp) ? clamp(parsed.temp, TEMP_MIN, TEMP_MAX) : conditions?.temp ?? DEFAULT_CONDITIONS.temp;
  const sliderHum = Number.isFinite(parsed.humidity)
    ? clamp(parsed.humidity, HUMIDITY_MIN, HUMIDITY_MAX)
    : conditions?.humidity ?? DEFAULT_CONDITIONS.humidity;

  const set = (key) => (value) => setDraft((d) => ({ ...d, [key]: value }));
  const fill = (c) => setDraft(toDraft(c));

  const apply = () => {
    if (!ok) return;
    onApply?.({ temp: parsed.temp, humidity: parsed.humidity });
  };

  const isActivePreset = (p) => ok && p.temp === parsed.temp && p.humidity === parsed.humidity;

  return (
    <div className="fixed inset-0 z-[2000] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div
        className="absolute inset-0 animate-fade-in bg-navy-950/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="glass relative w-full max-w-md animate-slide-up rounded-b-none bg-navy-900/95 sm:rounded-2xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
          noValidate
        >
          <div className="flex items-start justify-between gap-3 border-b border-white/5 px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-400/20 bg-teal-400/10 text-teal-300">
                <SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div>
                <h2 id={titleId} className="text-sm font-semibold tracking-tight text-slate-100">
                  Adjust conditions
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">Temperature and humidity drive the heat index.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-5 px-5 py-5">
            <div>
              <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-slate-500">Presets</p>
              <div className="flex flex-wrap gap-2">
                {CONDITION_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => fill(p)}
                    aria-pressed={isActivePreset(p)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      isActivePreset(p)
                        ? 'border-teal-400/50 bg-teal-400/15 text-teal-200'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/20 hover:bg-white/10'
                    }`}
                  >
                    {p.label}
                    <span className="ml-1.5 text-slate-500">
                      {p.temp}°C · {p.humidity}%
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <Field
              id={tempId}
              label="Temperature"
              icon={Thermometer}
              unit="°C"
              min={TEMP_MIN}
              max={TEMP_MAX}
              step={0.5}
              value={draft.temp}
              sliderValue={sliderTemp}
              error={errors.temp}
              onChange={set('temp')}
              inputRef={firstInputRef}
            />
            <Field
              id={humId}
              label="Humidity"
              icon={Droplets}
              unit="%"
              min={HUMIDITY_MIN}
              max={HUMIDITY_MAX}
              step={1}
              value={draft.humidity}
              sliderValue={sliderHum}
              error={errors.humidity}
              onChange={set('humidity')}
            />

            <div
              aria-live="polite"
              className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3"
            >
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-500">Preview heat index</p>
                <p className="font-display text-2xl font-bold tabular-nums text-slate-50">
                  {previewHi !== null ? `${previewHi.toFixed(1)} °C` : '–'}
                </p>
              </div>
              {meta ? (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold"
                  style={{ color: meta.color, borderColor: `${meta.color}55`, backgroundColor: `${meta.color}1a` }}
                >
                  <StatusDot color={meta.color} />
                  {meta.label} risk
                </span>
              ) : (
                <span className="text-xs text-coral-300">Fix the inputs to preview</span>
              )}
            </div>

            <p className="flex items-start gap-1.5 text-xs text-amber-300/90">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Demo inputs. Live weather is not connected in this MVP.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/5 px-5 py-4">
            <button
              type="button"
              onClick={() => fill(DEFAULT_CONDITIONS)}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset to default
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!ok}
                className="rounded-lg bg-gradient-to-r from-teal-500 to-cyan-500 px-4 py-2 text-xs font-semibold text-navy-950 shadow-glow transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none disabled:hover:brightness-100"
              >
                Apply
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

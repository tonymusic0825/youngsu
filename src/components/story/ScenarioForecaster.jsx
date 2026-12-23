import { useEffect, useMemo, useRef, useState } from 'react'
import { parseModel, forecast } from '../../lib/loadModel'
import { asset } from '../../lib/asset'
import { chartColor } from '../../lib/chartColor'

// Three-scenario load forecaster, like the one in the ELGIS app, running the
// project's real model in the browser. Each scenario sets a month and changes
// to a typical zone; the chart shows the forecast load for each hour.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const COLORS = ['#5cc8ff', '#a78bfa', '#fbbf24'].map(chartColor)

const START = [
  { name: 'Scenario 1', month: 1, popPct: 0, ev: 0, solar: 0 },
  { name: 'Scenario 2', month: 1, popPct: 40, ev: 0, solar: 10000 },
  { name: 'Scenario 3', month: 7, popPct: 0, ev: 0, solar: 0 },
]

// Chart padding (px). The chart is drawn at its real width so text stays readable on phones.
const P = { top: 16, right: 12, bottom: 30, left: 40 }

function Slider({ label, value, min, max, step, format, onChange, color }) {
  return (
    <label className="block">
      <span className="flex justify-between text-xs">
        <span className="text-slate-400">{label}</span>
        <span className="font-mono text-slate-200">{format(value)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1.5 w-full"
        style={{ accentColor: color }}
      />
    </label>
  )
}

export default function ScenarioForecaster({ weights, scalers, base, caption }) {
  const [model, setModel] = useState(null)
  const [scen, setScen] = useState(START)
  const [hover, setHover] = useState(null)
  const chartRef = useRef(null)
  const [W, setW] = useState(720)
  const H = W < 520 ? 220 : 300

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))))
    ro.observe(chartRef.current)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    let alive = true
    Promise.all([fetch(asset(weights)).then((r) => r.arrayBuffer()), fetch(asset(scalers)).then((r) => r.json())]).then(
      ([buf, sc]) => alive && setModel(parseModel(buf, sc)),
    )
    return () => {
      alive = false
    }
  }, [weights, scalers])

  const curves = useMemo(() => {
    if (!model) return null
    return scen.map((s) =>
      forecast(model, {
        month: s.month,
        population: base.population * (1 + s.popPct / 100),
        evChargers: base.evChargers + s.ev,
        solarKw: base.solarKw + s.solar,
        income: base.income,
      }),
    )
  }, [model, scen, base])

  const update = (i, patch) => setScen((all) => all.map((s, j) => (j === i ? { ...s, ...patch } : s)))

  // Scales
  const values = curves ? curves.flat() : [0, 1]
  const lo = Math.floor(Math.min(...values) / 5) * 5
  const hi = Math.ceil(Math.max(...values) / 5) * 5 || 5
  const x = (h) => P.left + (h / 23) * (W - P.left - P.right)
  const y = (v) => P.top + (1 - (v - lo) / (hi - lo || 1)) * (H - P.top - P.bottom)
  const ticks = []
  const step = hi - lo > 30 ? 10 : 5
  for (let t = lo; t <= hi; t += step) ticks.push(t)

  function onMove(e) {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    setHover(Math.max(0, Math.min(23, Math.round(((px - P.left) / (W - P.left - P.right)) * 23))))
  }

  return (
    <figure className="m-0">
      <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-panel/80 shadow-2xl shadow-black/40">
        <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="ml-2 truncate font-mono text-xs text-slate-400">POST /predict_all · running in your browser</span>
        </div>

        <div className="p-4 sm:p-6">
          {/* Chart */}
          <div className="relative" ref={chartRef}>
            <p className="mb-2 font-mono text-[11px] tracking-wider text-slate-400 uppercase">Forecast load, typical zone (MW)</p>
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="h-auto w-full touch-none select-none"
              role="img"
              aria-label="Forecast hourly load for three scenarios"
              onPointerMove={onMove}
              onPointerLeave={() => setHover(null)}
            >
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={P.left} x2={W - P.right} y1={y(t)} y2={y(t)} style={{ stroke: 'color-mix(in oklab, var(--color-white) 7%, transparent)' }} />
                  <text x={P.left - 8} y={y(t) + 4} textAnchor="end" fontSize="11" style={{ fill: 'var(--color-slate-400)' }} fontFamily="var(--font-mono)">
                    {t}
                  </text>
                </g>
              ))}
              {(W < 520 ? [0, 12, 23] : [0, 6, 12, 18, 23]).map((h) => (
                <text key={h} x={x(h)} y={H - 10} textAnchor={h === 0 ? 'start' : h === 23 ? 'end' : 'middle'} fontSize="11" style={{ fill: 'var(--color-slate-400)' }} fontFamily="var(--font-mono)">
                  {String(h).padStart(2, '0')}:00
                </text>
              ))}
              {curves &&
                curves.map((c, i) => (
                  <path
                    key={i}
                    d={c.map((v, h) => `${h ? 'L' : 'M'}${x(h).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}
                    fill="none"
                    style={{ stroke: COLORS[i] }}
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                ))}
              {curves && hover != null && (
                <g>
                  <line x1={x(hover)} x2={x(hover)} y1={P.top} y2={H - P.bottom} style={{ stroke: 'color-mix(in oklab, var(--color-white) 25%, transparent)' }} strokeDasharray="3 3" />
                  {curves.map((c, i) => (
                    <circle key={i} cx={x(hover)} cy={y(c[hover])} r="4" style={{ fill: 'var(--color-panel)', stroke: COLORS[i] }} strokeWidth="2" />
                  ))}
                </g>
              )}
            </svg>
            {!model && (
              <span className="absolute inset-0 flex items-center justify-center font-mono text-xs text-slate-400">loading model…</span>
            )}
            <p className="mt-1 h-5 font-mono text-xs text-slate-400" aria-live="polite">
              {curves && hover != null
                ? `${String(hover).padStart(2, '0')}:00 · ` + curves.map((c, i) => `S${i + 1} ${c[hover].toFixed(1)} MW`).join(' · ')
                : 'Hover the chart to read each hour.'}
            </p>
          </div>

          {/* Scenario controls */}
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {scen.map((s, i) => {
              const c = curves?.[i]
              const peak = c ? Math.max(...c) : null
              const peakHour = c ? c.indexOf(peak) : null
              return (
                <div key={i} className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-sm font-medium text-white">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[i] }} />
                      {s.name}
                    </span>
                    {peak != null && (
                      <span className="font-mono text-[11px] text-slate-400">
                        peak <span className="text-slate-100">{peak.toFixed(1)} MW</span> @ {String(peakHour).padStart(2, '0')}:00
                      </span>
                    )}
                  </div>
                  <label className="mt-3 block">
                    <span className="text-xs text-slate-400">Month</span>
                    <select
                      value={s.month}
                      onChange={(e) => update(i, { month: Number(e.target.value) })}
                      className="mt-1 block h-9 w-full rounded-lg border border-white/10 bg-ink px-2 text-sm text-slate-200"
                    >
                      {MONTHS.map((m, k) => (
                        <option key={m} value={k + 1}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="mt-3 space-y-3">
                    <Slider label="Population growth" value={s.popPct} min={0} max={100} step={5} format={(v) => `+${v}%`} onChange={(v) => update(i, { popPct: v })} color={COLORS[i]} />
                    <Slider label="Rooftop solar added" value={s.solar} min={0} max={20000} step={1000} format={(v) => `+${(v / 1000).toFixed(0)} MW`} onChange={(v) => update(i, { solar: v })} color={COLORS[i]} />
                    <Slider label="EV chargers added" value={s.ev} min={0} max={2} step={1} format={(v) => `+${v}`} onChange={(v) => update(i, { ev: v })} color={COLORS[i]} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
      {caption && <figcaption className="mt-3 text-sm leading-relaxed text-slate-400">{caption}</figcaption>}
    </figure>
  )
}

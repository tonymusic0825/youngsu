import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { chartColor } from '../../lib/chartColor'

// Line chart of validation loss for two architectures, drawn as SVG in the
// site's colours. "Full run" shows the whole curve; "Zoom" shows the second
// half, where the gap between the two models is visible.
//
// data: { baseline: [[millionsOfTokens, loss], ...], modern: [...] }
// Other charts pass their own `series`, `formatX`, `xLabel` and `cap`.

const W = 720
const H = 320
const PAD = { top: 20, right: 64, bottom: 36, left: 52 }

const SERIES = [
  { key: 'baseline', label: 'GPT-2 style', color: '#94a3b8', labelDy: -4 },
  { key: 'modern', label: 'Llama style', color: '#5cc8ff', bold: true, labelDy: 12 },
]

const fmtTokens = (m) => (m >= 1000 ? `${(m / 1000).toFixed(m % 1000 ? 1 : 0)}B` : `${Math.round(m)}M`)

function niceTicks(min, max, count) {
  const step = (max - min) / count
  const mag = 10 ** Math.floor(Math.log10(step))
  const nice = [1, 2, 2.5, 5, 10].find((n) => n * mag >= step) * mag
  const ticks = []
  for (let v = Math.ceil(min / nice) * nice; v <= max + 1e-9; v += nice) ticks.push(+v.toFixed(6))
  return ticks
}

export default function LossChart({ data, caption, series = SERIES, formatX = fmtTokens, cap = 2.2, xLabel = 'tokens' }) {
  const SERIESLIST = series
  const FMT = formatX
  const [zoom, setZoom] = useState(false)
  const [hover, setHover] = useState(null) // index into the x points

  const view = useMemo(() => {
    const ref0 = data[SERIESLIST[SERIESLIST.length - 1].key]
    const xs = ref0.map((p) => p[0])
    const xMax = xs[xs.length - 1]
    // Loss starts near 8.4 and falls fast, so the full view starts at the first
    // point where both curves are below CAP; the zoom view shows the second half.
    const CAP = cap
    const firstReadable = xs.find((x0, i) => SERIESLIST.every((s) => data[s.key][i]?.[1] <= CAP)) ?? 0
    const xMin = zoom ? xMax / 2 : firstReadable
    const visible = SERIESLIST.flatMap((s) => data[s.key].filter((p) => p[0] >= xMin && p[1] != null).map((p) => p[1]))
    const yMin = Math.min(...visible)
    const yMax = Math.max(...visible)
    const pad = (yMax - yMin) * 0.08
    return { xMin, xMax, yMin: yMin - pad, yMax: yMax + pad }
  }, [data, zoom, SERIESLIST, cap])

  const x = (v) => PAD.left + ((v - view.xMin) / (view.xMax - view.xMin)) * (W - PAD.left - PAD.right)
  const y = (v) => PAD.top + (1 - (v - view.yMin) / (view.yMax - view.yMin)) * (H - PAD.top - PAD.bottom)

  const paths = SERIESLIST.map((s) => {
    const pts = data[s.key].filter((p) => p[0] >= view.xMin)
    // A null value breaks the line (used where a series isn't comparable across a gap)
    let pen = 'M'
    const d = pts
      .map((p) => {
        if (p[1] == null) {
          pen = 'M'
          return ''
        }
        const seg = `${pen}${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`
        pen = 'L'
        return seg
      })
      .join(' ')
    return { ...s, d, last: pts[pts.length - 1] }
  })

  const points = data[SERIESLIST[SERIESLIST.length - 1].key].filter((p) => p[0] >= view.xMin).map((p) => p[0])
  const yTicks = niceTicks(view.yMin, view.yMax, 4)
  const xTicks = niceTicks(view.xMin, view.xMax, 5)

  function onMove(e) {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / rect.width) * W
    let best = 0
    points.forEach((p, i) => {
      if (Math.abs(x(p) - px) < Math.abs(x(points[best]) - px)) best = i
    })
    setHover(best)
  }

  const hx = hover != null ? points[hover] : null
  const hv = hx != null ? SERIESLIST.map((s) => ({ ...s, v: data[s.key].find((p) => p[0] === hx)?.[1] })) : null

  return (
    <figure className="my-10">
      <div className="rounded-2xl border border-white/[0.08] bg-panel/70 p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-4 font-mono text-xs">
            {SERIESLIST.map((s) => (
              <span key={s.key} className="inline-flex items-center gap-2 text-slate-300">
                <span className="h-0.5 w-4 rounded" style={{ background: chartColor(s.color) }} />
                {s.label}
              </span>
            ))}
          </div>
          <div className="flex rounded-full border border-white/10 p-0.5 font-mono text-xs" role="group" aria-label="Chart range">
            {[
              ['Full run', false],
              ['Zoom on end', true],
            ].map(([label, z]) => (
              <button
                key={label}
                type="button"
                aria-pressed={zoom === z}
                onClick={() => setZoom(z)}
                className={`rounded-full px-3 py-1.5 transition ${zoom === z ? 'bg-accent/20 text-accent-soft' : 'text-slate-400 hover:text-white'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full touch-none select-none"
          role="img"
          aria-label={caption}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        >
          {/* grid + axes */}
          {yTicks.map((t) => (
            <g key={`y${t}`}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} style={{ stroke: 'color-mix(in oklab, var(--color-white) 7%, transparent)' }} />
              <text x={PAD.left - 10} y={y(t) + 4} textAnchor="end" fontSize="11" style={{ fill: 'var(--color-slate-400)' }} fontFamily="var(--font-mono)">
                {t.toFixed(zoom ? 2 : 1)}
              </text>
            </g>
          ))}
          {xTicks.map((t) => (
            <text key={`x${t}`} x={x(t)} y={H - 12} textAnchor="middle" fontSize="11" style={{ fill: 'var(--color-slate-400)' }} fontFamily="var(--font-mono)">
              {FMT(t)}
            </text>
          ))}

          {/* lines */}
          {paths.map((p) => (
            <motion.path
              key={`${p.key}-${zoom}`}
              d={p.d}
              fill="none"
              style={{ stroke: chartColor(p.color) }}
              strokeWidth={p.bold ? 2.5 : 2}
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0.4 }}
              whileInView={{ pathLength: 1, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
            />
          ))}

          {/* end labels */}
          {paths.map((p) => (
            <text
              key={`l${p.key}`}
              x={x(p.last[0]) + 8}
              y={y(p.last[1]) + (p.labelDy ?? 4)}
              fontSize="12"
              style={{ fill: chartColor(p.color) }}
              fontFamily="var(--font-mono)"
            >
              {p.last[1].toFixed(3)}
            </text>
          ))}

          {/* hover readout */}
          {hv && (
            <g>
              <line x1={x(hx)} x2={x(hx)} y1={PAD.top} y2={H - PAD.bottom} style={{ stroke: 'color-mix(in oklab, var(--color-white) 25%, transparent)' }} strokeDasharray="3 3" />
              {hv.map((s) =>
                s.v != null && s.v <= view.yMax ? <circle key={s.key} cx={x(hx)} cy={y(s.v)} r="4" style={{ fill: 'var(--color-panel)', stroke: chartColor(s.color) }} strokeWidth="2" /> : null,
              )}
            </g>
          )}
        </svg>

        <p className="mt-2 h-5 font-mono text-xs text-slate-400" aria-live="polite">
          {hv
            ? `${FMT(hx)} ${xLabel} · ${hv.filter((s) => s.v != null).map((s) => `${s.label} ${s.v.toFixed(3)}`).join(' · ')}`
            : 'Hover the chart to read values'}
        </p>
      </div>
      {caption && <figcaption className="mt-3 text-sm leading-relaxed text-slate-400">{caption}</figcaption>}
    </figure>
  )
}

import { useRef, useState } from 'react'
import { asset } from '../../lib/asset'

// Before/after slider: drag the handle (or use the arrow keys) to compare an
// original image with the model's reconstruction. Thumbnails switch examples.
//
// pairs: [{ orig: 'images/...webp', recon: 'images/...webp', title?: 'shown above the picker' }, ...]
// The defaults fit the VQ-VAE page (tall 1:2 slices); square images pass
// aspect '1 / 1', a wider boxWidth and fewer thumbCols.

export default function CompareSlider({
  pairs,
  command,
  labels = ['Original', 'Reconstruction'],
  metric,
  caption,
  aspect = '1 / 2',
  boxWidth = 260,
  thumbCols = 8,
  listLabel = 'Test-set examples',
}) {
  const [index, setIndex] = useState(0)
  const [pos, setPos] = useState(50) // % from the left
  const boxRef = useRef(null)
  const dragging = useRef(false)

  function moveTo(clientX) {
    const r = boxRef.current.getBoundingClientRect()
    setPos(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)))
  }

  const pair = pairs[index]

  return (
    <figure className="m-0">
      <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-panel/80 shadow-2xl shadow-black/40">
        <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="ml-2 truncate font-mono text-xs text-slate-400">{command}</span>
        </div>

        <div
          className="grid items-center gap-8 p-5 sm:p-8 md:grid-cols-[minmax(0,var(--box))_1fr] md:gap-12"
          style={{ '--box': `${boxWidth}px` }}
        >
          {/* The comparison */}
          <div
            ref={boxRef}
            className="relative mx-auto w-full cursor-ew-resize touch-none overflow-hidden rounded-xl border border-white/10 bg-black select-none"
            style={{ aspectRatio: aspect, maxWidth: boxWidth }}
            onPointerDown={(e) => {
              dragging.current = true
              e.currentTarget.setPointerCapture(e.pointerId)
              moveTo(e.clientX)
            }}
            onPointerMove={(e) => dragging.current && moveTo(e.clientX)}
            onPointerUp={() => (dragging.current = false)}
          >
            <img src={asset(pair.recon)} alt={pair.title ? `${labels[1]}: ${pair.title}` : `${labels[1]} by the model`} className="absolute inset-0 h-full w-full object-cover" draggable="false" />
            <img
              src={asset(pair.orig)}
              alt={pair.title ? `${labels[0]}: ${pair.title}` : labels[0]}
              className="absolute inset-0 h-full w-full object-cover"
              style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
              draggable="false"
            />
            <span className="absolute top-2 left-2 rounded-md bg-ink/80 px-2 py-1 font-mono text-[10px] text-slate-200 backdrop-blur">
              {labels[0]}
            </span>
            <span className="absolute top-2 right-2 rounded-md bg-accent/80 px-2 py-1 font-mono text-[10px] text-white backdrop-blur">
              {labels[1]}
            </span>
            {/* Handle */}
            <div className="pointer-events-none absolute inset-y-0" style={{ left: `${pos}%` }}>
              <div className="absolute inset-y-0 -ml-px w-0.5 bg-white/90 shadow-[0_0_12px_rgba(92,200,255,0.9)]" />
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={pos}
              onChange={(e) => setPos(Number(e.target.value))}
              aria-label={`Compare ${labels[0].toLowerCase()} and ${labels[1].toLowerCase()}`}
              className="absolute inset-x-0 bottom-0 h-11 w-full cursor-ew-resize opacity-0"
            />
            <span
              className="pointer-events-none absolute top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-ink/80 font-mono text-xs text-white backdrop-blur"
              style={{ left: `${pos}%` }}
            >
              ⇆
            </span>
          </div>

          {/* Side panel */}
          <div className="min-w-0">
            {metric && (
              <div className="mb-6">
                <p className="text-gradient text-5xl font-semibold tracking-tight">{metric.value}</p>
                <p className="mt-2 text-sm text-slate-400">{metric.label}</p>
              </div>
            )}
            {pair.title && <p className="mb-5 min-h-[3.5rem] text-lg leading-snug text-white">“{pair.title}”</p>}
            <p className="mb-3 font-mono text-[11px] tracking-wider text-slate-400 uppercase">{listLabel}</p>
            <div
              className="grid max-w-md gap-2"
              style={{ gridTemplateColumns: `repeat(${thumbCols}, minmax(0, 1fr))` }}
              role="group"
              aria-label="Choose an example"
            >
              {pairs.map((p, i) => (
                <button
                  key={p.orig}
                  type="button"
                  onClick={() => {
                    setIndex(i)
                    setPos(50)
                  }}
                  aria-pressed={i === index}
                  aria-label={p.title ?? `Example ${i + 1}`}
                  className={`overflow-hidden rounded-lg border transition ${
                    i === index ? 'border-accent shadow-[0_0_18px_-6px_rgb(23_149_221)]' : 'border-white/10 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={asset(p.recon)} alt="" className="w-full object-cover" style={{ aspectRatio: aspect }} draggable="false" />
                </button>
              ))}
            </div>
            <p className="mt-5 font-mono text-[11px] text-slate-400">Drag across the image to compare.</p>
          </div>
        </div>
      </div>
      {caption && <figcaption className="mt-3 text-sm leading-relaxed text-slate-400">{caption}</figcaption>}
    </figure>
  )
}

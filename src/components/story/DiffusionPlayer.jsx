import { useEffect, useRef, useState } from 'react'
import { useInView } from 'motion/react'
import { Play, RotateCcw } from 'lucide-react'
import { asset } from '../../lib/asset'

// Plays real frames saved from the MNIST diffusion model: pick a digit and
// watch it form out of noise, or drag the slider through the timesteps.
//
// The frames come from one greyscale sprite image: one row per digit (0–9),
// one 28×28 cell per saved frame. Greys are recoloured with the site palette.

const CELL = 28

// grey 0..255 → colour, via the site's blues
const STOPS = [
  [0, [5, 7, 13]],
  [0.35, [10, 34, 58]],
  [0.65, [23, 149, 221]],
  [0.85, [92, 200, 255]],
  [1, [240, 249, 255]],
]
const LUT = Array.from({ length: 256 }, (_, v) => {
  const x = v / 255
  const i = STOPS.findIndex(([p]) => p >= x)
  if (i <= 0) return STOPS[0][1]
  const [p0, c0] = STOPS[i - 1]
  const [p1, c1] = STOPS[i]
  const k = (x - p0) / (p1 - p0)
  return c0.map((c, j) => Math.round(c + (c1[j] - c) * k))
})

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Loads the sprite once and returns its pixels (or null while loading)
function useSprite(src) {
  const [pixels, setPixels] = useState(null)
  useEffect(() => {
    let alive = true
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const ctx = c.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(img, 0, 0)
      if (alive) setPixels(ctx.getImageData(0, 0, img.width, img.height))
    }
    img.src = asset(src)
    return () => {
      alive = false
    }
  }, [src])
  return pixels
}

// Draws one 28×28 frame onto a canvas, recoloured
function drawFrame(canvas, pixels, digit, frame) {
  if (!canvas || !pixels) return
  const ctx = canvas.getContext('2d')
  const out = ctx.createImageData(CELL, CELL)
  for (let y = 0; y < CELL; y++) {
    for (let x = 0; x < CELL; x++) {
      const src = ((digit * CELL + y) * pixels.width + frame * CELL + x) * 4
      const [r, g, b] = LUT[pixels.data[src]]
      const dst = (y * CELL + x) * 4
      out.data[dst] = r
      out.data[dst + 1] = g
      out.data[dst + 2] = b
      out.data[dst + 3] = 255
    }
  }
  ctx.putImageData(out, 0, 0)
}

export default function DiffusionPlayer({ sprite, frames, timestep, startDigit = 3, fps = 22, caption }) {
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const inView = useInView(wrapRef, { once: true, margin: '-80px' })
  const pixels = useSprite(sprite)
  const [digit, setDigit] = useState(startDigit)
  const [frame, setFrame] = useState(() => (reduceMotion() ? frames - 1 : 0))
  const [running, setRunning] = useState(false) // started by a button
  const [touched, setTouched] = useState(false) // user has taken control

  // Plays by itself the first time it scrolls into view, until the user takes over
  const autoplay = inView && pixels && !touched && !reduceMotion()
  const playing = (running || autoplay) && frame < frames - 1

  // Advance frames while playing (stops by itself at the last frame)
  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => setFrame((f) => Math.min(f + 1, frames - 1)), 1000 / fps)
    return () => clearInterval(timer)
  }, [playing, frames, fps])

  useEffect(() => drawFrame(canvasRef.current, pixels, digit, frame), [pixels, digit, frame])

  function pick(d) {
    setDigit(d)
    setTouched(true)
    if (reduceMotion()) {
      setFrame(frames - 1)
      return
    }
    setFrame(0)
    setRunning(true)
  }

  const t = timestep(frame)
  const done = frame >= frames - 1

  return (
    <figure ref={wrapRef} className="m-0">
      <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-panel/80 shadow-2xl shadow-black/40">
        <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="ml-2 truncate font-mono text-xs text-slate-400">python sample_cond.py</span>
        </div>

        <div className="grid gap-8 p-5 sm:p-8 md:grid-cols-[minmax(0,320px)_1fr] md:items-center">
          {/* The image */}
          <div className="relative mx-auto aspect-square w-full max-w-[320px] overflow-hidden rounded-xl border border-white/10 bg-ink">
            <canvas
              ref={canvasRef}
              width={CELL}
              height={CELL}
              role="img"
              aria-label={`Diffusion model generating the digit ${digit}, step t = ${t}`}
              className="h-full w-full [image-rendering:pixelated]"
            />
            <span className="absolute bottom-2 left-2 rounded-md bg-ink/80 px-2 py-1 font-mono text-[11px] text-slate-300 backdrop-blur">
              t = {t}
            </span>
          </div>

          {/* Controls */}
          <div className="min-w-0">
            <p className="font-mono text-xs text-slate-400">
              <span className="text-accent">❯</span> Please input your desired number:
            </p>
            <div className="mt-4 grid grid-cols-5 gap-2" role="group" aria-label="Choose a digit">
              {Array.from({ length: 10 }, (_, d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => pick(d)}
                  aria-pressed={d === digit}
                  className={`h-12 rounded-xl border font-mono text-lg transition ${
                    d === digit
                      ? 'border-accent bg-accent/20 text-white shadow-[0_0_20px_-6px_rgb(23_149_221)]'
                      : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            <label className="mt-7 block">
              <span className="flex justify-between font-mono text-[11px] text-slate-400">
                <span>pure noise · t = {timestep(0)}</span>
                <span>finished · t = 0</span>
              </span>
              <input
                type="range"
                min={0}
                max={frames - 1}
                value={frame}
                onChange={(e) => {
                  setTouched(true)
                  setRunning(false)
                  setFrame(Number(e.target.value))
                }}
                aria-label="Denoising step"
                className="mt-3 w-full accent-[#1795dd]"
              />
            </label>

            <button
              type="button"
              onClick={() => {
                if (done) return pick(digit) // start over
                setTouched(true) // carry on from the slider's position
                setRunning(true)
              }}
              className="mt-5 inline-flex h-11 items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-5 text-sm text-slate-200 transition hover:border-white/25 hover:bg-white/[0.07]"
            >
              {done ? <RotateCcw size={15} /> : <Play size={15} />}
              {done ? 'Generate again' : playing ? 'Denoising…' : 'Play'}
            </button>
          </div>
        </div>
      </div>
      {caption && <figcaption className="mt-3 text-sm leading-relaxed text-slate-400">{caption}</figcaption>}
    </figure>
  )
}

// A row of every digit's finished image, from the same sprite
export function DigitStrip({ sprite, frames, caption }) {
  const pixels = useSprite(sprite)
  const refs = useRef([])
  useEffect(() => {
    refs.current.forEach((c, d) => drawFrame(c, pixels, d, frames - 1))
  }, [pixels, frames])

  return (
    <figure className="my-10">
      <div className="grid grid-cols-5 gap-2 rounded-2xl border border-white/[0.08] bg-panel/70 p-3 sm:grid-cols-10 sm:p-4">
        {Array.from({ length: 10 }, (_, d) => (
          <canvas
            key={d}
            ref={(el) => (refs.current[d] = el)}
            width={CELL}
            height={CELL}
            role="img"
            aria-label={`Generated digit ${d}`}
            className="aspect-square w-full rounded-lg border border-white/[0.06] [image-rendering:pixelated]"
          />
        ))}
      </div>
      {caption && <figcaption className="mt-3 text-sm leading-relaxed text-slate-400">{caption}</figcaption>}
    </figure>
  )
}

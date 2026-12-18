import { useEffect, useRef, useState } from 'react'
import { useInView } from 'motion/react'
import { Play, RotateCcw } from 'lucide-react'
import { asset } from '../../lib/asset'

// Plays real generations saved by the model: pick a prompt and watch the
// image form from noise (t = 0) to the final image (t = 1), or scrub through it.
//
// Each prompt has a frame strip (frames side by side) and a final image:
//   <dir>/<slug>.webp and <dir>/<slug>-final.webp
// Strips are only downloaded when their prompt is picked.

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function FlowPlayer({ dir, prompts, frames, command, settings, fps = 10, caption }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })
  const [index, setIndex] = useState(0)
  const [frame, setFrame] = useState(() => (reduceMotion() ? frames - 1 : 0))
  const [running, setRunning] = useState(false)
  const [touched, setTouched] = useState(false)
  const [loaded, setLoaded] = useState({}) // slug → strip ready

  const slug = prompts[index].slug
  const stripReady = loaded[slug]

  // Download the strip for the selected prompt
  useEffect(() => {
    if (loaded[slug]) return
    let alive = true
    const img = new Image()
    img.onload = () => alive && setLoaded((l) => ({ ...l, [slug]: true }))
    img.src = asset(`${dir}/${slug}.webp`)
    return () => {
      alive = false
    }
  }, [slug, dir, loaded])

  // Plays once by itself when first seen, until the user takes over
  const autoplay = inView && !touched && !reduceMotion()
  const playing = (running || autoplay) && stripReady && frame < frames - 1

  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => setFrame((f) => Math.min(f + 1, frames - 1)), 1000 / fps)
    return () => clearInterval(timer)
  }, [playing, frames, fps])

  function pick(i) {
    setIndex(i)
    setTouched(true)
    if (reduceMotion()) {
      setFrame(frames - 1)
      return
    }
    setFrame(0)
    setRunning(true)
  }

  const done = frame >= frames - 1
  const t = (frame / (frames - 1)).toFixed(2)
  // While the strip loads, show the finished image
  const showFinal = !stripReady

  return (
    <figure ref={ref} className="m-0">
      <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-panel/80 shadow-2xl shadow-black/40">
        <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="ml-2 truncate font-mono text-xs text-slate-400">{command}</span>
        </div>

        <div className="grid gap-6 p-4 sm:p-6 md:grid-cols-[minmax(0,384px)_1fr] md:gap-8">
          {/* Image */}
          <div className="relative mx-auto aspect-square w-full max-w-[384px] overflow-hidden rounded-xl border border-white/10 bg-ink">
            <div
              role="img"
              aria-label={`Generated image for "${prompts[index].text}", step t = ${t}`}
              className="absolute inset-0 bg-no-repeat"
              style={
                showFinal
                  ? { backgroundImage: `url(${asset(`${dir}/${slug}-final.webp`)})`, backgroundSize: 'cover' }
                  : {
                      backgroundImage: `url(${asset(`${dir}/${slug}.webp`)})`,
                      backgroundSize: `${frames * 100}% 100%`,
                      backgroundPosition: `${(frame / (frames - 1)) * 100}% 0`,
                    }
              }
            />
            <span className="absolute bottom-2 left-2 rounded-md bg-ink/80 px-2 py-1 font-mono text-[11px] text-slate-200 backdrop-blur">
              {showFinal ? 'loading steps…' : `t = ${t}`}
            </span>
          </div>

          {/* Prompts and controls */}
          <div className="min-w-0">
            <p className="font-mono text-xs text-slate-400">
              <span className="text-accent">❯</span> Enter your prompt:
            </p>
            <p className="mt-2 min-h-[3.5rem] text-lg leading-snug text-white">“{prompts[index].text}”</p>

            <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Choose a prompt">
              {prompts.map((p, i) => (
                <button
                  key={p.slug}
                  type="button"
                  onClick={() => pick(i)}
                  aria-pressed={i === index}
                  className={`rounded-full border px-3 py-1.5 text-left text-xs transition ${
                    i === index
                      ? 'border-accent bg-accent/20 text-white'
                      : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {p.short}
                </button>
              ))}
            </div>

            <label className="mt-6 block">
              <span className="flex justify-between font-mono text-[11px] text-slate-400">
                <span>noise · t = 0</span>
                <span>image · t = 1</span>
              </span>
              <input
                type="range"
                min={0}
                max={frames - 1}
                value={frame}
                disabled={!stripReady}
                onChange={(e) => {
                  setTouched(true)
                  setRunning(false)
                  setFrame(Number(e.target.value))
                }}
                aria-label="Generation step"
                className="mt-2 w-full accent-[#1795dd]"
              />
            </label>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setTouched(true)
                  if (done) setFrame(0)
                  setRunning(true)
                }}
                disabled={!stripReady}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 text-sm text-slate-200 transition hover:border-white/25 hover:bg-white/[0.07] disabled:opacity-50"
              >
                {done ? <RotateCcw size={14} /> : <Play size={14} />}
                {done ? 'Replay' : playing ? 'Generating…' : 'Play'}
              </button>
              {settings && <span className="font-mono text-[11px] text-slate-400">{settings}</span>}
            </div>
          </div>
        </div>
      </div>
      {caption && <figcaption className="mt-3 text-sm leading-relaxed text-slate-400">{caption}</figcaption>}
    </figure>
  )
}

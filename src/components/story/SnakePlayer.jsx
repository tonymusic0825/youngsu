import { useEffect, useRef, useState } from 'react'
import { useInView } from 'motion/react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { SnakeEnv, parseWeights, qValues, argmax } from '../../lib/snakeAgent'
import { asset } from '../../lib/asset'

// The trained Snake agent playing live in the browser, with its 16 inputs and
// its Q-values for each move shown as it plays.

const GRID = 20
const SPEEDS = [
  ['Slow', 6],
  ['Normal', 15],
  ['Fast', 40],
  ['Turbo', 150],
]
const ACTIONS = ['Straight', 'Right', 'Left']
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Snake colour from head (t=0) to tail (t=1)
function bodyColor(t) {
  const stops = [
    [0, [224, 242, 254]],
    [0.15, [92, 200, 255]],
    [0.6, [23, 149, 221]],
    [1, [14, 74, 115]],
  ]
  const i = Math.max(1, stops.findIndex(([p]) => p >= t))
  const [p0, c0] = stops[i - 1]
  const [p1, c1] = stops[i]
  const k = Math.min(1, (t - p0) / (p1 - p0 || 1))
  return `rgb(${c0.map((c, j) => Math.round(c + (c1[j] - c) * k)).join(',')})`
}

function draw(canvas, env) {
  if (!canvas) return
  const size = canvas.clientWidth
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  if (canvas.width !== Math.round(size * dpr)) {
    canvas.width = Math.round(size * dpr)
    canvas.height = Math.round(size * dpr)
  }
  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const c = size / GRID
  ctx.fillStyle = '#05070d'
  ctx.fillRect(0, 0, size, size)

  // faint dot grid
  ctx.fillStyle = 'rgba(255,255,255,0.06)'
  for (let x = 0; x < GRID; x++) for (let y = 0; y < GRID; y++) ctx.fillRect(x * c + c / 2 - 0.75, y * c + c / 2 - 0.75, 1.5, 1.5)

  // food
  const [fx, fy] = env.food
  ctx.shadowColor = 'rgba(139,124,255,0.9)'
  ctx.shadowBlur = c * 0.8
  ctx.fillStyle = '#a78bfa'
  ctx.beginPath()
  ctx.arc(fx * c + c / 2, fy * c + c / 2, c * 0.32, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0

  // snake, tail first so the head draws on top
  const n = env.snake.length
  for (let i = n - 1; i >= 0; i--) {
    const [x, y] = env.snake[i]
    if (x < 0 || y < 0 || x >= GRID || y >= GRID) continue
    const pad = i === 0 ? c * 0.06 : c * 0.12
    ctx.fillStyle = bodyColor(n > 1 ? i / (n - 1) : 0)
    if (i === 0) {
      ctx.shadowColor = 'rgba(92,200,255,0.8)'
      ctx.shadowBlur = c * 0.7
    }
    ctx.beginPath()
    ctx.roundRect(x * c + pad, y * c + pad, c - pad * 2, c - pad * 2, c * 0.22)
    ctx.fill()
    ctx.shadowBlur = 0
  }
}

// One input shown as a small lit/unlit tile
function Input({ label, on, value }) {
  return (
    <span
      title={label}
      className={`flex h-8 min-w-0 items-center justify-center rounded-md border font-mono text-[11px] transition-colors duration-150 ${
        on ? 'border-accent/60 bg-accent/25 text-white' : 'border-white/[0.07] bg-white/[0.02] text-slate-400'
      }`}
    >
      {value ?? label}
    </span>
  )
}

export default function SnakePlayer({ weights, caption }) {
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const envRef = useRef(null)
  const wRef = useRef(null)
  const inView = useInView(wrapRef, { margin: '-60px' })
  const [ready, setReady] = useState(false)
  const [paused, setPaused] = useState(() => reduceMotion())
  const [speed, setSpeed] = useState(1)
  const [view, setView] = useState({ obs: null, q: null, action: null, score: 0 })
  const [stats, setStats] = useState({ games: 0, best: 0, total: 0 })
  const [crash, setCrash] = useState(null)

  // Load the weights once
  useEffect(() => {
    let alive = true
    fetch(asset(weights))
      .then((r) => r.arrayBuffer())
      .then((buf) => {
        if (!alive) return
        wRef.current = parseWeights(buf)
        envRef.current = new SnakeEnv(GRID, GRID)
        draw(canvasRef.current, envRef.current)
        setReady(true)
      })
    return () => {
      alive = false
    }
  }, [weights])

  const running = ready && inView && !paused && crash == null

  // Game loop: step at the chosen speed while visible and not paused
  useEffect(() => {
    if (!running) return
    const env = envRef.current
    const W = wRef.current
    const perSec = SPEEDS[speed][1]
    let raf
    let last = performance.now()
    let acc = 0
    const tick = (now) => {
      acc += Math.min(now - last, 250)
      last = now
      const due = Math.floor((acc * perSec) / 1000)
      if (due > 0) {
        acc -= (due * 1000) / perSec
        for (let i = 0; i < due; i++) {
          const obs = env.obs()
          const q = qValues(W, obs)
          const action = argmax(q)
          const res = env.step(action)
          if (res.done) {
            const score = env.score
            setStats((s) => ({ games: s.games + 1, best: Math.max(s.best, score), total: s.total + score }))
            setCrash(score)
            draw(canvasRef.current, env)
            setView({ obs, q, action, score })
            return
          }
        }
        draw(canvasRef.current, env)
        // Show what it sees now and the move it's about to make
        const now = env.obs()
        const qNow = qValues(W, now)
        setView({ obs: now, q: qNow, action: argmax(qNow), score: env.score })
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [running, speed])

  // After a crash, show it briefly, then start a new game
  useEffect(() => {
    if (crash == null) return
    const timer = setTimeout(() => {
      envRef.current.reset()
      draw(canvasRef.current, envRef.current)
      setView({ obs: null, q: null, action: null, score: 0 })
      setCrash(null)
    }, 1400)
    return () => clearTimeout(timer)
  }, [crash])

  // Redraw when the canvas changes size
  useEffect(() => {
    const ro = new ResizeObserver(() => envRef.current && draw(canvasRef.current, envRef.current))
    ro.observe(canvasRef.current)
    return () => ro.disconnect()
  }, [])

  const { obs, q, action, score } = view
  const qMin = q ? Math.min(...q) : 0
  const qMax = q ? Math.max(...q) : 1
  const o = obs ?? Array(16).fill(0)
  const avg = stats.games ? (stats.total / stats.games).toFixed(1) : '–'

  return (
    <figure ref={wrapRef} className="m-0">
      <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-panel/80 shadow-2xl shadow-black/40">
        <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="ml-2 truncate font-mono text-xs text-slate-400">python main.py eval · live in your browser</span>
        </div>

        <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {/* Board */}
          <div className="relative mx-auto aspect-square w-full max-w-[460px] overflow-hidden rounded-xl border border-white/10">
            <canvas ref={canvasRef} className="block h-full w-full" role="img" aria-label={`Snake agent playing, score ${score}`} />
            <span className="absolute top-2 left-2 rounded-md bg-ink/80 px-2 py-1 font-mono text-xs text-slate-200 backdrop-blur">
              score {score}
            </span>
            {!ready && (
              <span className="absolute inset-0 flex items-center justify-center font-mono text-xs text-slate-400">loading weights…</span>
            )}
            {crash != null && (
              <span className="absolute inset-0 flex flex-col items-center justify-center bg-ink/60 backdrop-blur-[2px]">
                <span className="font-mono text-xs text-slate-300">crashed</span>
                <span className="mt-1 text-4xl font-semibold text-white">{crash}</span>
              </span>
            )}
          </div>

          {/* What it sees and thinks */}
          <div className="min-w-0 space-y-5">
            <div className="grid grid-cols-4 gap-2 text-center">
              {[
                ['score', score],
                ['best', stats.best],
                ['games', stats.games],
                ['average', avg],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg border border-white/[0.07] bg-white/[0.02] py-2">
                  <p className="font-mono text-base text-white">{v}</p>
                  <p className="font-mono text-[10px] tracking-wide text-slate-400 uppercase">{k}</p>
                </div>
              ))}
            </div>

            <div>
              <p className="mb-2 font-mono text-[11px] tracking-wider text-slate-400 uppercase">What it sees · 16 inputs</p>
              <div className="space-y-1.5">
                {[
                  ['danger, 1 step', [['S', o[0]], ['R', o[1]], ['L', o[2]]]],
                  ['danger, 2 steps', [['S', o[3]], ['R', o[4]], ['L', o[5]]]],
                  ['heading', [['←', o[6]], ['→', o[7]], ['↑', o[8]], ['↓', o[9]]]],
                  ['food is', [['←', o[10]], ['→', o[11]], ['↑', o[12]], ['↓', o[13]]]],
                ].map(([label, cells]) => (
                  <div key={label} className="grid grid-cols-[6.5rem_1fr] items-center gap-2">
                    <span className="text-xs text-slate-400">{label}</span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {cells.map(([l, v]) => (
                        <Input key={l} label={l} on={v === 1} />
                      ))}
                    </div>
                  </div>
                ))}
                <div className="grid grid-cols-[6.5rem_1fr] items-center gap-2">
                  <span className="text-xs text-slate-400">food offset</span>
                  <div className="grid grid-cols-4 gap-1.5">
                    <span className="col-span-2">
                      <Input label="dx" value={`x ${o[14] >= 0 ? '+' : ''}${o[14].toFixed(2)}`} on={false} />
                    </span>
                    <span className="col-span-2">
                      <Input label="dy" value={`y ${o[15] >= 0 ? '+' : ''}${o[15].toFixed(2)}`} on={false} />
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <p className="mb-2 font-mono text-[11px] tracking-wider text-slate-400 uppercase">What it thinks · Q-values</p>
              <div className="space-y-1.5">
                {ACTIONS.map((name, i) => {
                  const chosen = action === i
                  const width = q ? 8 + ((q[i] - qMin) / (qMax - qMin || 1)) * 92 : 0
                  return (
                    <div key={name} className="grid grid-cols-[4.5rem_1fr_3.5rem] items-center gap-2">
                      <span className={`text-xs ${chosen ? 'text-white' : 'text-slate-400'}`}>{name}</span>
                      <div className="h-2.5 overflow-hidden rounded-full bg-white/[0.05]">
                        <div
                          className={`h-full rounded-full ${chosen ? 'bg-gradient-to-r from-accent to-accent-soft' : 'bg-slate-500/50'}`}
                          style={{ width: `${width}%` }}
                        />
                      </div>
                      <span className={`text-right font-mono text-xs ${chosen ? 'text-accent-soft' : 'text-slate-400'}`}>
                        {q ? q[i].toFixed(1) : '–'}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                disabled={!ready}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 text-sm text-slate-200 transition hover:border-white/25 hover:bg-white/[0.07] disabled:opacity-50"
              >
                {paused ? <Play size={14} /> : <Pause size={14} />}
                {paused ? 'Play' : 'Pause'}
              </button>
              <button
                type="button"
                onClick={() => {
                  envRef.current?.reset()
                  draw(canvasRef.current, envRef.current)
                  setView({ obs: null, q: null, action: null, score: 0 })
                  setCrash(null)
                }}
                disabled={!ready}
                aria-label="New game"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-slate-200 transition hover:border-white/25 hover:bg-white/[0.07] disabled:opacity-50"
              >
                <RotateCcw size={14} />
              </button>
              <div className="ml-auto flex rounded-full border border-white/10 p-0.5 font-mono text-xs" role="group" aria-label="Speed">
                {SPEEDS.map(([label], i) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={speed === i}
                    onClick={() => setSpeed(i)}
                    className={`rounded-full px-2.5 py-1.5 transition ${speed === i ? 'bg-accent/20 text-accent-soft' : 'text-slate-400 hover:text-white'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      {caption && <figcaption className="mt-3 text-sm leading-relaxed text-slate-400">{caption}</figcaption>}
    </figure>
  )
}

import { useEffect, useRef, useState } from 'react'
import { useInView } from 'motion/react'

// An animated illustration of the uqimageproc server design (not its code):
// clients queue until the connection semaphore lets them in, each connection
// gets its own thread, shared statistics are updated under a lock, and a
// dedicated signal thread prints the statistics when SIGHUP arrives.

const OPS = ['rotate 90', 'flip h', 'scale 640 480', 'rotate 180', 'flip v', 'scale 128 128']
const STAGES = ['receive image', 'transform', 'send response']
const TICK = 100 // ms
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

let nextId = 1
const newClient = () => ({
  id: nextId++,
  op: OPS[Math.floor(Math.random() * OPS.length)],
  fail: Math.random() < 0.15, // e.g. not a valid image
  progress: 0,
  speed: 0.018 + Math.random() * 0.02,
})

function Stat({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-white/[0.05] py-1.5 last:border-0">
      <span className="text-xs text-slate-400">{label}</span>
      <span className="font-mono text-sm text-white tabular-nums">{value}</span>
    </div>
  )
}

export default function ServerSim({ caption }) {
  const ref = useRef(null)
  const inView = useInView(ref, { margin: '-60px' })
  const [maxConns, setMaxConns] = useState(3)
  const [sim, setSim] = useState({ queue: [], active: [], completed: 0, ok: 0, fail: 0, ops: 0 })
  const [log, setLog] = useState([])
  const [auto, setAuto] = useState(() => !reduceMotion())
  const { queue, active } = sim
  const stats = sim

  // One pure simulation step: advance threads, record finished ones, then
  // admit waiting clients while a slot is free (sem_wait before accept)
  function step(s, limit) {
    const moved = s.active.map((t) => ({ ...t, progress: Math.min(1, t.progress + t.speed) }))
    const done = moved.filter((t) => t.progress >= 1)
    let running = moved.filter((t) => t.progress < 1)
    let waiting = s.queue
    const free = Math.max(0, limit - running.length)
    running = [...running, ...waiting.slice(0, free)]
    waiting = waiting.slice(free)
    const ok = done.filter((t) => !t.fail).length
    return {
      queue: waiting,
      active: running,
      completed: s.completed + done.length,
      ok: s.ok + ok,
      fail: s.fail + done.length - ok,
      ops: s.ops + ok,
    }
  }

  useEffect(() => {
    if (!inView) return
    const timer = setInterval(() => setSim((s) => step(s, maxConns)), TICK)
    return () => clearInterval(timer)
  }, [inView, maxConns])

  const addClients = (n) => {
    const fresh = Array.from({ length: n }, newClient) // created outside the state update
    setSim((s) => ({ ...s, queue: [...s.queue, ...fresh].slice(0, 12) }))
  }

  // A steady trickle of clients while auto mode is on
  useEffect(() => {
    if (!auto || !inView) return
    const timer = setInterval(() => addClients(1), 900)
    return () => clearInterval(timer)
  }, [auto, inView])

  function sighup() {
    const lines = [
      `Currently connected clients: ${active.length}`,
      `Num completed clients: ${stats.completed}`,
      `Successfully processed HTTP requests: ${stats.ok}`,
      `HTTP requests unsuccessful: ${stats.fail}`,
      `Operations on images completed: ${stats.ops}`,
    ]
    setLog((l) => [...l.slice(-10), '$ kill -HUP <pid>', ...lines])
  }

  return (
    <figure ref={ref} className="m-0">
      <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-panel/80 shadow-2xl shadow-black/40">
        <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="ml-2 truncate font-mono text-xs text-slate-400">./uqimageproc --maxConns {maxConns} · simulation</span>
        </div>

        <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[1fr_1.4fr_1fr]">
          {/* Waiting clients */}
          <div className="min-w-0 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
            <p className="font-mono text-[11px] tracking-wider text-slate-400 uppercase">Waiting · {queue.length}</p>
            <p className="mt-1 text-xs text-slate-400">Blocked on the connection semaphore</p>
            <ul className="mt-3 space-y-1.5">
              {queue.length === 0 && <li className="font-mono text-xs text-slate-500">no one waiting</li>}
              {queue.map((c) => (
                <li key={c.id} className="flex items-center justify-between rounded-md border border-white/[0.06] bg-ink/60 px-2.5 py-1.5 font-mono text-xs">
                  <span className="text-slate-300">client #{c.id}</span>
                  <span className="text-slate-400">{c.op}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Server threads */}
          <div className="min-w-0 rounded-xl border border-accent/25 bg-accent/[0.04] p-4">
            <div className="flex items-baseline justify-between">
              <p className="font-mono text-[11px] tracking-wider text-accent-soft uppercase">Client threads</p>
              <p className="font-mono text-xs text-slate-300">
                {active.length} / {maxConns} slots
              </p>
            </div>
            <ul className="mt-3 space-y-2">
              {Array.from({ length: Math.max(maxConns, active.length) }, (_, i) => {
                const t = active[i]
                if (!t)
                  return (
                    <li key={`free-${i}`} className="rounded-lg border border-dashed border-white/10 px-3 py-3 font-mono text-xs text-slate-500">
                      free slot
                    </li>
                  )
                const stage = STAGES[Math.min(2, Math.floor(t.progress * 3))]
                return (
                  <li key={t.id} className="rounded-lg border border-white/[0.08] bg-ink/70 px-3 py-2.5">
                    <div className="flex justify-between font-mono text-xs">
                      <span className="text-white">thread · client #{t.id}</span>
                      <span className={t.fail && t.progress > 0.66 ? 'text-amber-300' : 'text-slate-400'}>
                        {t.fail && t.progress > 0.66 ? 'invalid image' : t.op}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className={`h-full rounded-full ${t.fail && t.progress > 0.66 ? 'bg-amber-400' : 'bg-gradient-to-r from-accent to-accent-soft'}`}
                        style={{ width: `${t.progress * 100}%` }}
                      />
                    </div>
                    <p className="mt-1.5 font-mono text-[10px] text-slate-400">{stage}</p>
                  </li>
                )
              })}
            </ul>
          </div>

          {/* Stats and signal thread */}
          <div className="min-w-0 space-y-4">
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
              <p className="mb-2 font-mono text-[11px] tracking-wider text-slate-400 uppercase">Shared stats · locked</p>
              <Stat label="Connected" value={active.length} />
              <Stat label="Completed" value={stats.completed} />
              <Stat label="HTTP OK" value={stats.ok} />
              <Stat label="HTTP failed" value={stats.fail} />
              <Stat label="Image operations" value={stats.ops} />
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-ink p-3">
              <p className="font-mono text-[11px] tracking-wider text-slate-400 uppercase">stderr · signal thread</p>
              <pre className="mt-2 h-28 overflow-y-auto font-mono text-[10.5px] leading-relaxed whitespace-pre-wrap text-slate-300" aria-live="polite">
                {log.length ? log.join('\n') : 'Send SIGHUP to print the stats.'}
              </pre>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.06] px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => addClients(6)}
            className="h-10 rounded-full bg-accent px-4 text-sm font-medium text-white transition hover:bg-accent-soft hover:text-ink"
          >
            Send 6 clients
          </button>
          <button
            type="button"
            onClick={sighup}
            className="h-10 rounded-full border border-white/10 bg-white/[0.03] px-4 font-mono text-sm text-slate-200 transition hover:border-white/25 hover:bg-white/[0.07]"
          >
            kill -HUP
          </button>
          <button
            type="button"
            onClick={() => setAuto((a) => !a)}
            aria-pressed={auto}
            className="h-10 rounded-full border border-white/10 bg-white/[0.03] px-4 text-sm text-slate-200 transition hover:border-white/25 hover:bg-white/[0.07]"
          >
            {auto ? 'Stop traffic' : 'Start traffic'}
          </button>
          <label className="ml-auto flex items-center gap-3 text-xs text-slate-400">
            <span className="font-mono">--maxConns</span>
            <input type="range" min={1} max={5} value={maxConns} onChange={(e) => setMaxConns(Number(e.target.value))} className="w-28 accent-[#1795dd]" />
            <span className="w-3 font-mono text-slate-200">{maxConns}</span>
          </label>
        </div>
      </div>
      {caption && <figcaption className="mt-3 text-sm leading-relaxed text-slate-400">{caption}</figcaption>}
    </figure>
  )
}

import { motion } from 'motion/react'
import { profile } from '../data/profile'

// A code-editor style window showing a "model config" about you,
// with a little training loss curve underneath.

const Key = ({ children }) => <span className="text-accent-soft">"{children}"</span>
const Str = ({ children }) => <span className="text-emerald-300">"{children}"</span>

function Value({ value }) {
  if (Array.isArray(value)) {
    return (
      <>
        [
        {value.map((v, i) => (
          <span key={v}>
            <Str>{v}</Str>
            {i < value.length - 1 && ', '}
          </span>
        ))}
        ]
      </>
    )
  }
  return <Str>{value}</Str>
}

// A decaying, slightly noisy curve — looks like a real training loss
const LOSS_PATH = (() => {
  const pts = []
  for (let i = 0; i <= 60; i++) {
    const x = (i / 60) * 300
    // SVG y grows downward, so subtract: starts near the top, decays toward the bottom
    const y = 62 - 52 * Math.exp(-i / 11) - Math.sin(i * 1.7) * 2.2 * Math.exp(-i / 30)
    pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
  }
  return pts.join(' ')
})()

export default function ConfigPanel() {
  const entries = Object.entries(profile.config)

  return (
    <div className="relative">
      {/* Glow behind the panel */}
      <div className="absolute -inset-px rounded-2xl bg-gradient-to-br from-accent/50 via-white/5 to-violet/40 opacity-60 blur-[2px]" />

      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-panel/80 shadow-2xl backdrop-blur-xl">
        {/* Window chrome */}
        <div className="flex items-center gap-2 border-b border-white/5 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="ml-3 font-mono text-xs text-slate-500">youngsu.config.json</span>
        </div>

        <pre className="overflow-x-auto px-5 py-5 font-mono text-[12.5px] leading-6 text-slate-400">
          {'{\n'}
          {entries.map(([k, v], i) => (
            <span key={k}>
              {'  '}
              <Key>{k}</Key>: <Value value={v} />
              {i < entries.length - 1 ? ',' : ''}
              {'\n'}
            </span>
          ))}
          {'}'}
        </pre>

        {/* Training curve */}
        <div className="border-t border-white/5 px-5 pt-4 pb-5">
          <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-slate-500">
            <span>
              <span className="text-emerald-400">●</span> training curiosity.pt
            </span>
            <span>epoch ∞</span>
          </div>
          <svg viewBox="0 0 300 70" className="h-16 w-full" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="loss-stroke" x1="0" x2="1">
                <stop offset="0%" stopColor="#8b7cff" />
                <stop offset="100%" stopColor="#5cc8ff" />
              </linearGradient>
            </defs>
            <motion.path
              d={LOSS_PATH}
              fill="none"
              stroke="url(#loss-stroke)"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 2.4, delay: 1, ease: 'easeOut' }}
            />
          </svg>
          <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-600">
            <span>loss</span>
            <span className="text-slate-400">0.0042 ↓</span>
          </div>
        </div>
      </div>
    </div>
  )
}

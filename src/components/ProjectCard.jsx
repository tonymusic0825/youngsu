import { motion } from 'motion/react'
import { Link } from 'react-router'
import { ArrowRight, ArrowUpRight, Lock } from 'lucide-react'
import { asset } from '../lib/asset'
import { hasStory } from '../data/stories'

// Card with a glow that follows the cursor ("spotlight" effect).
// The cursor position is written to CSS variables, so no React re-renders.
function onPointerMove(e) {
  const rect = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--x', `${e.clientX - rect.left}px`)
  e.currentTarget.style.setProperty('--y', `${e.clientY - rect.top}px`)
}

const STATUS = {
  complete: { label: 'shipped', dot: 'bg-emerald-400' },
  'in-progress': { label: 'training', dot: 'bg-amber-400 animate-pulse' },
}

export default function ProjectCard({ project, index = 0 }) {
  const { id, title, blurb, image, tags, kind, status, link } = project
  const s = STATUS[status] ?? STATUS.complete
  // Projects with a case study open it on the site; others go to GitHub
  const story = hasStory(id)
  const Wrapper = story ? Link : link ? 'a' : 'div'
  const wrapperProps = story
    ? { to: `/projects/${id}` }
    : link
      ? { href: link, target: '_blank', rel: 'noreferrer' }
      : {}

  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay: index * 0.1, ease: [0.22, 1, 0.36, 1] }}
    >
      <Wrapper
        {...wrapperProps}
        onPointerMove={onPointerMove}
        className="project-card group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-panel/60 transition duration-300 hover:-translate-y-1 hover:border-accent/40"
      >
        {/* Spotlight that follows the cursor */}
        <div
          className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              'radial-gradient(420px circle at var(--x) var(--y), rgb(23 149 221 / 0.14), transparent 45%)',
          }}
        />

        <div className="relative aspect-[16/10] overflow-hidden">
          <img
            src={asset(image)}
            alt={`${title} preview`}
            loading="lazy"
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />
          <div className="card-fade absolute inset-0 bg-gradient-to-t from-panel via-panel/10 to-transparent" />
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-ink/70 px-2.5 py-1 font-mono text-[11px] text-slate-300 backdrop-blur">
            <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
            {s.label}
          </span>
        </div>

        <div className="relative flex flex-1 flex-col p-6">
          <div className="flex items-start justify-between gap-4">
            <h3 className="text-lg font-semibold text-white">{title}</h3>
            {story ? (
              <ArrowRight
                size={18}
                className="mt-1 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-accent-soft"
              />
            ) : link ? (
              <ArrowUpRight
                size={18}
                className="mt-1 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-soft"
              />
            ) : (
              <span className="mt-1 inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-slate-500">
                <Lock size={12} /> private
              </span>
            )}
          </div>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-400">{blurb}</p>
          {story && (
            <p className="mt-4 font-mono text-xs text-accent-soft">
              read the case study <span className="inline-block transition-transform group-hover:translate-x-0.5">→</span>
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            {[kind, ...tags].map((t) => (
              <span
                key={t}
                className="rounded-md border border-white/[0.06] bg-white/[0.03] px-2 py-0.5 font-mono text-[11px] text-slate-400"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </Wrapper>
    </motion.div>
  )
}

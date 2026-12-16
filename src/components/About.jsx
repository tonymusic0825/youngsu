import { motion } from 'motion/react'
import SectionHeading from './SectionHeading'
import { asset } from '../lib/asset'
import { story, highlights, timeline, skills, focusAreas, spokenLanguages, interests } from '../data/about'

const ease = [0.22, 1, 0.36, 1]
const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-40px' },
  transition: { duration: 0.6, delay, ease },
})

// Small titled card used in the right-hand column
function Panel({ title, children, delay = 0 }) {
  return (
    <motion.div {...fadeUp(delay)} className="rounded-2xl border border-white/[0.07] bg-panel/70 p-5 backdrop-blur">
      <p className="mb-4 font-mono text-[11px] tracking-wider text-slate-500 uppercase">{title}</p>
      {children}
    </motion.div>
  )
}

function SkillBar({ name, level, label, index }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-sm">
        <span className="text-slate-200">{name}</span>
        <span className="font-mono text-[11px] text-slate-500">{label}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-accent to-accent-soft"
          initial={{ width: 0 }}
          whileInView={{ width: `${level}%` }}
          viewport={{ once: true }}
          transition={{ duration: 1, delay: 0.2 + index * 0.08, ease }}
        />
      </div>
    </div>
  )
}

export default function About() {
  return (
    <section id="about" className="relative border-y border-white/5 bg-panel/30">
      <div className="bg-grid pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_60%)]" />

      <div className="relative mx-auto max-w-6xl px-6 py-28">
        <SectionHeading index="01" kicker="about" title="How I got here" />

        {/* Story + highlight tiles */}
        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-5 text-lg leading-relaxed text-slate-400 text-justify hyphens-auto">
            {story.map((p, i) => (
              <motion.p key={i} {...fadeUp(i * 0.08)}>
                {p}
              </motion.p>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {highlights.map((h, i) => (
              <motion.div
                key={h.label}
                {...fadeUp(i * 0.07)}
                className="group rounded-2xl border border-white/[0.07] bg-panel/70 p-5 transition hover:border-accent/40"
              >
                <p className="text-gradient text-3xl font-semibold tracking-tight">{h.value}</p>
                <p className="mt-2 text-sm font-medium text-slate-200">{h.label}</p>
                <p className="mt-0.5 text-xs text-slate-500">{h.detail}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Timeline + side panels */}
        <div className="mt-20 grid gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <motion.p {...fadeUp()} className="mb-8 font-mono text-[11px] tracking-wider text-slate-500 uppercase">
              the journey so far
            </motion.p>
            <ol className="relative space-y-8 border-l border-white/10 pl-7">
              {timeline.map((t, i) => (
                <motion.li
                  key={t.year + t.title}
                  initial={{ opacity: 0, x: -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.5, delay: i * 0.05, ease }}
                  className="relative"
                >
                  <span className="absolute top-1.5 -left-[33px] h-2.5 w-2.5 rounded-full border-2 border-ink bg-accent shadow-[0_0_12px_rgb(23_149_221)]" />
                  <p className="font-mono text-xs text-accent-soft">{t.year}</p>
                  <p className="mt-1 font-medium text-white">{t.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-400">{t.text}</p>
                </motion.li>
              ))}
            </ol>
          </div>

          <div className="space-y-4">
            <motion.div {...fadeUp()} className="relative">
              <div className="absolute -inset-4 rounded-[2rem] bg-accent/15 blur-3xl" />
              <img
                src={asset('images/about-aiv2.webp')}
                alt="A developer's desk with monitors showing code"
                loading="lazy"
                className="relative aspect-[4/3] w-full rounded-2xl border border-white/10 object-cover"
              />
            </motion.div>

            <Panel title="languages i code in">
              <div className="space-y-3.5">
                {skills.map((s, i) => (
                  <SkillBar key={s.name} {...s} index={i} />
                ))}
              </div>
            </Panel>

            <Panel title="focus areas" delay={0.05}>
              <div className="flex flex-wrap gap-2">
                {focusAreas.map((f) => (
                  <span key={f} className="rounded-md border border-accent/20 bg-accent/[0.07] px-2.5 py-1 font-mono text-xs text-accent-soft">
                    {f}
                  </span>
                ))}
              </div>
            </Panel>

            <div className="grid gap-4 sm:grid-cols-2">
              <Panel title="i speak" delay={0.1}>
                <ul className="space-y-2 text-sm">
                  {spokenLanguages.map((l) => (
                    <li key={l.name} className="flex justify-between gap-3">
                      <span className="text-slate-200">{l.name}</span>
                      <span className="text-right font-mono text-[11px] text-slate-500">{l.level}</span>
                    </li>
                  ))}
                </ul>
              </Panel>
              <Panel title="off the clock" delay={0.15}>
                <ul className="space-y-2 text-sm text-slate-300">
                  {interests.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </Panel>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

import { motion } from 'motion/react'
import { ArrowDown, ArrowRight, FileText } from 'lucide-react'
import NeuralBackground from './NeuralBackground'
import ConfigPanel from './ConfigPanel'
import { useTypewriter } from '../hooks/useTypewriter'
import { profile } from '../data/profile'
import { asset } from '../lib/asset'

// Staggered fade-up for the hero's text lines
const container = { hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: 0.15 } } }
const item = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } },
}

export default function Hero() {
  const typed = useTypewriter(profile.typing)

  return (
    <section id="top" className="relative isolate flex min-h-svh items-center overflow-hidden pt-24 pb-16">
      {/* Background layers: grid, neural net, glows, fade into the page */}
      <div className="bg-grid absolute inset-0 -z-20 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
      <NeuralBackground className="absolute inset-0 -z-10" />
      <div className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-accent/20 blur-[120px]" />
      <div className="pointer-events-none absolute right-0 bottom-0 -z-10 h-80 w-80 rounded-full bg-violet/10 blur-[110px]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-b from-transparent to-ink" />

      <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-6 lg:grid-cols-[1.15fr_0.85fr]">
        <motion.div variants={container} initial="hidden" animate="show" className="min-w-0">
          <motion.p variants={item} className="mb-6 font-mono text-xs text-slate-500 sm:text-sm">
            <span className="text-accent">❯</span> loading youngsu.model
            <span className="text-slate-600"> ··· </span>
            <span className="text-emerald-400">ready</span>
          </motion.p>

          <motion.h1
            variants={item}
            className="text-[2.75rem] leading-[1.05] font-semibold tracking-tight text-white sm:text-6xl lg:text-7xl"
          >
            Hi, I'm
            <br />
            <span className="text-gradient whitespace-nowrap">{profile.name}.</span>
          </motion.h1>

          {/* min-h keeps the layout from jumping while text is typed/deleted */}
          <motion.p variants={item} className="mt-6 min-h-[2.5em] text-xl text-slate-300 sm:min-h-0 sm:text-2xl">
            I build <span className="font-mono text-accent-soft">{typed}</span>
            <span className="caret ml-0.5 text-accent">▍</span>
          </motion.p>

          <motion.p variants={item} className="mt-5 max-w-xl leading-relaxed text-slate-400">
            {profile.intro}
          </motion.p>

          <motion.div variants={item} className="mt-9 flex flex-wrap items-center gap-3">
            <a
              href="#projects"
              className="group inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-medium text-white shadow-[0_0_40px_-8px_rgb(23_149_221)] transition hover:bg-accent-soft hover:text-ink"
            >
              See my work
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
            </a>
            <a
              href={asset(profile.resume)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-6 py-3 text-sm text-slate-200 backdrop-blur transition hover:border-white/25 hover:bg-white/[0.07]"
            >
              <FileText size={16} /> Resume
            </a>
            <div className="ml-1 flex gap-4 font-mono text-sm">
              <a href={profile.links.github} target="_blank" rel="noreferrer" className="text-slate-500 transition hover:text-white">
                github↗
              </a>
              <a href={profile.links.linkedin} target="_blank" rel="noreferrer" className="text-slate-500 transition hover:text-white">
                linkedin↗
              </a>
            </div>
          </motion.div>
        </motion.div>

        <motion.div
          className="min-w-0"
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <ConfigPanel />
        </motion.div>
      </div>

      <a
        href="#about"
        aria-label="Scroll to about"
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-slate-600 transition hover:text-slate-300 sm:block"
      >
        <motion.span className="block" animate={{ y: [0, 6, 0] }} transition={{ duration: 2, repeat: Infinity }}>
          <ArrowDown size={18} />
        </motion.span>
      </a>
    </section>
  )
}

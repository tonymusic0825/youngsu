import { motion } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { profile } from '../data/profile'
import { asset } from '../lib/asset'
import EmailCard from './EmailCard'

const YEAR = new Date().getFullYear()

export default function Footer() {
  const links = [
    { label: 'GitHub', href: profile.links.github },
    { label: 'LinkedIn', href: profile.links.linkedin },
    { label: 'Resume', href: asset(profile.resume) },
  ]

  return (
    <footer id="contact" className="relative overflow-hidden">
      <div className="pointer-events-none absolute bottom-0 left-1/2 h-72 w-[40rem] -translate-x-1/2 translate-y-1/2 rounded-full bg-accent/20 blur-[120px]" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7 }}
        className="relative mx-auto max-w-6xl px-6 pt-28 pb-12"
      >
        <p className="mb-3 font-mono text-xs tracking-wider text-accent uppercase">{'// 03 · contact'}</p>
        <h2 className="max-w-3xl text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          Let's build something <span className="text-gradient">intelligent</span>.
        </h2>
        <p className="mt-5 max-w-xl text-slate-400">
          Have a project, a role, or just want to talk about AI? I'd love to hear from you.
        </p>

        {profile.email && <EmailCard email={profile.email} />}

        <div className="mt-10 flex flex-wrap gap-3">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              target="_blank"
              rel="noreferrer"
              className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-5 py-2.5 text-sm text-slate-200 transition hover:border-accent/50 hover:bg-accent/10"
            >
              {l.label}
              <ArrowUpRight size={15} className="text-slate-500 transition group-hover:text-accent-soft" />
            </a>
          ))}
        </div>

        <div className="mt-24 flex flex-col justify-between gap-2 border-t border-white/5 pt-6 font-mono text-xs text-slate-600 sm:flex-row">
          <span>© {YEAR} {profile.name}</span>
          <span>built with react · tailwind · claude</span>
        </div>
      </motion.div>
    </footer>
  )
}

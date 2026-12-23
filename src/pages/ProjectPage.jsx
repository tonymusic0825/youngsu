import { useEffect } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { motion, useScroll } from 'motion/react'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import StoryBlocks, { HeroVisual } from '../components/story/StoryBlocks'
import TableOfContents from '../components/story/TableOfContents'
import Footer from '../components/Footer'
import { stories } from '../data/stories'
import { projects } from '../data/projects'
import { profile } from '../data/profile'
import { asset } from '../lib/asset'
import ThemeToggle from '../components/ThemeToggle'

const ease = [0.22, 1, 0.36, 1]
const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay, ease },
})

// The project to suggest at the end: the next featured one in projects.js
function nextProjectAfter(id) {
  const list = projects.filter((p) => p.featured)
  const i = list.findIndex((p) => p.id === id)
  return list.length > 1 ? list[(i + 1) % list.length] : null
}

function TopBar() {
  const { scrollYProgress } = useScroll()
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/5 bg-ink/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link
          to="/#projects"
          className="group inline-flex h-11 items-center gap-2 rounded-full pr-3 text-sm text-slate-300 transition hover:text-white"
        >
          <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-0.5" />
          All projects
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link to="/" className="font-mono text-sm text-slate-100">
            <span className="text-accent">~/</span>youngsu<span className="caret text-accent">_</span>
          </Link>
        </div>
      </div>
      {/* Reading progress */}
      <motion.div
        style={{ scaleX: scrollYProgress }}
        className="absolute bottom-0 left-0 h-px w-full origin-left bg-gradient-to-r from-accent-soft via-accent to-violet"
      />
    </header>
  )
}

export default function ProjectPage() {
  const { id } = useParams()
  const story = stories[id]
  const project = projects.find((p) => p.id === id)

  useEffect(() => {
    if (!story) return
    const before = document.title
    document.title = `${story.title} · ${profile.name}`
    return () => {
      document.title = before
    }
  }, [story])

  if (!story) return <Navigate to="/#projects" replace />

  const next = nextProjectAfter(id)
  const nextHasStory = next && stories[next.id]

  return (
    <>
      <TopBar />

      {/* overflow-x-clip stops the background glow widening the page on phones */}
      <main className="relative overflow-x-clip">
        <div className="pointer-events-none absolute top-0 left-1/2 -z-10 h-[30rem] w-[50rem] -translate-x-1/2 -translate-y-1/3 rounded-full bg-accent/10 blur-[120px]" />

        {/* Hero */}
        <section className="mx-auto max-w-6xl px-6 pt-36">
          <motion.p {...fadeUp(0)} className="font-mono text-xs tracking-wider text-accent uppercase">
            {'// case study · '}
            {story.kicker}
          </motion.p>
          <motion.h1
            {...fadeUp(0.08)}
            className="mt-5 text-5xl leading-[1.02] font-semibold tracking-tight text-white sm:text-6xl lg:text-7xl"
          >
            {story.title}
          </motion.h1>
          <motion.p {...fadeUp(0.16)} className="mt-6 max-w-3xl text-xl leading-relaxed text-slate-400">
            {story.tagline}
          </motion.p>

          <motion.dl
            {...fadeUp(0.24)}
            className="mt-12 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-white/[0.08] pt-6 md:grid-cols-4"
          >
            {story.meta.map((m) => (
              <div key={m.label}>
                <dt className="font-mono text-[11px] tracking-wider text-slate-400 uppercase">{m.label}</dt>
                <dd className="mt-2 text-[15px] leading-snug text-slate-200">{m.value}</dd>
              </div>
            ))}
            {project?.link && (
              <div>
                <dt className="font-mono text-[11px] tracking-wider text-slate-400 uppercase">Code</dt>
                <dd className="mt-2">
                  <a
                    href={project.link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[15px] text-accent-soft transition hover:text-white"
                  >
                    GitHub <ArrowUpRight size={14} />
                  </a>
                </dd>
              </div>
            )}
          </motion.dl>

          <motion.div {...fadeUp(0.32)} className="mt-12">
            {story.hero.type !== 'image' ? (
              <HeroVisual hero={story.hero} />
            ) : (
              <img
                src={asset(story.hero.src)}
                alt={story.hero.alt}
                className="aspect-[16/8] w-full rounded-3xl border border-white/[0.08] object-cover"
              />
            )}
          </motion.div>

          {story.stats && (
            <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
              {story.stats.map((s) => (
                <div key={s.label} className="rounded-2xl border border-white/[0.07] bg-panel/60 p-5">
                  <p className="text-gradient text-3xl font-semibold tracking-tight">{s.value}</p>
                  <p className="mt-1.5 text-sm text-slate-400">{s.label}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Contents + story */}
        <div className="mx-auto mt-24 flex max-w-6xl items-start gap-16 px-6">
          <aside className="sticky top-28 hidden w-56 shrink-0 lg:block">
            <TableOfContents sections={story.sections} />
          </aside>

          <article className="max-w-[44rem] min-w-0 flex-1">
            {story.sections.map((s, i) => (
              <section key={s.id} id={s.id} className="scroll-mt-28 pb-16">
                <p className="font-mono text-xs text-accent-soft">{String(i + 1).padStart(2, '0')}</p>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-[2rem]">{s.title}</h2>
                <StoryBlocks blocks={s.blocks} />
              </section>
            ))}
          </article>
        </div>

        {/* Next project */}
        {next && (
          <section className="mx-auto max-w-6xl px-6 pt-8 pb-8">
            {(() => {
              const inner = (
                <>
                  <img
                    src={asset(next.image)}
                    alt=""
                    className="aspect-[16/10] w-full rounded-2xl object-cover sm:w-72"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs tracking-wider text-slate-400 uppercase">Next project</p>
                    <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{next.title}</p>
                    <p className="mt-2 max-w-lg text-slate-400">{next.blurb}</p>
                  </div>
                  <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/10 text-accent-soft transition group-hover:border-accent/50 group-hover:bg-accent/10 sm:flex">
                    {nextHasStory ? <ArrowRight size={20} /> : <ArrowUpRight size={20} />}
                  </span>
                </>
              )
              const cls =
                'group flex flex-col gap-6 rounded-3xl border border-white/[0.08] bg-panel/60 p-5 transition hover:border-accent/40 sm:flex-row sm:items-center sm:p-6'
              if (nextHasStory) return <Link to={`/projects/${next.id}`} className={cls}>{inner}</Link>
              if (next.link) return <a href={next.link} target="_blank" rel="noreferrer" className={cls}>{inner}</a>
              return <div className={cls}>{inner}</div>
            })()}
          </section>
        )}
      </main>

      <Footer />
    </>
  )
}

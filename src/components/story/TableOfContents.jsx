import { useEffect, useState } from 'react'

// Sticky "Contents" list that highlights the section you're reading.
export default function TableOfContents({ sections }) {
  const [active, setActive] = useState(sections[0]?.id)

  useEffect(() => {
    const els = sections.map((s) => document.getElementById(s.id)).filter(Boolean)
    // A section counts as "current" once its heading passes the top 30% of the screen
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting)
        if (visible.length) setActive(visible[0].target.id)
      },
      { rootMargin: '-20% 0px -70% 0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [sections])

  return (
    <nav aria-label="Contents">
      <p className="mb-4 font-mono text-[11px] tracking-wider text-slate-400 uppercase">Contents</p>
      <ol className="border-l border-white/[0.08]">
        {sections.map((s, i) => {
          const on = s.id === active
          return (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                onClick={(e) => {
                  e.preventDefault()
                  document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  history.replaceState(null, '', `#${s.id}`)
                }}
                aria-current={on ? 'true' : undefined}
                className={`-ml-px flex gap-3 border-l-2 py-2 pl-4 text-sm transition ${
                  on ? 'border-accent text-white' : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className={`font-mono text-[11px] leading-5 ${on ? 'text-accent-soft' : 'text-slate-400'}`}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                {s.title}
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

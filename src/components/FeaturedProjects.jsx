import SectionHeading from './SectionHeading'
import ProjectCard from './ProjectCard'
import { projects } from '../data/projects'

export default function FeaturedProjects() {
  const featured = projects.filter((p) => p.featured)
  const others = projects.length - featured.length

  return (
    <section id="projects" className="relative mx-auto max-w-6xl px-6 py-28">
      <SectionHeading index="02" kicker="featured work" title="Things I've built">
        A few projects I'm proud of, from models that paint to agents that teach themselves to play.
      </SectionHeading>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {featured.map((p, i) => (
          <ProjectCard key={p.id} project={p} index={i} />
        ))}
      </div>

      {/* Will link to the full Projects page once it exists */}
      <p className="mt-10 font-mono text-sm text-slate-500">
        <span className="text-accent">+{others}</span> more projects · full list coming soon
      </p>
    </section>
  )
}

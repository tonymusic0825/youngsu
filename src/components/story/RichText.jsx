// Tiny formatter for story text, so content files stay plain strings:
//   **bold**   → highlighted text
//   *italic*   → emphasis
//   `code`     → inline code
//   [label](https://…) → link (new tab); [label](/projects/x) → in-site link
import { Link } from 'react-router'

const LINK_CLASS =
  'text-accent-soft underline decoration-accent/40 underline-offset-4 transition hover:text-white hover:decoration-white/60'
const TOKEN = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|\*[^*\s][^*]*\*)/g

export default function RichText({ children }) {
  const parts = String(children).split(TOKEN)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={i} className="text-slate-100 italic">
          {part.slice(1, -1)}
        </em>
      )
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[0.85em] text-accent-soft [font-variant-ligatures:none]">
          {part.slice(1, -1)}
        </code>
      )
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (link && link[2].startsWith('/')) {
      return (
        <Link key={i} to={link[2]} className={LINK_CLASS}>
          {link[1]}
        </Link>
      )
    }
    if (link) {
      return (
        <a
          key={i}
          href={link[2]}
          target="_blank"
          rel="noreferrer"
          className={LINK_CLASS}
        >
          {link[1]}
        </a>
      )
    }
    return part
  })
}

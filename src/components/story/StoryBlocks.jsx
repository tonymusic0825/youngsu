import { motion } from 'motion/react'
import RichText from './RichText'
import LossChart from './LossChart'
import StreamedStory from './StreamedStory'
import DiffusionPlayer, { DigitStrip } from './DiffusionPlayer'
import SnakePlayer from './SnakePlayer'
import CompareSlider from './CompareSlider'
import ScenarioForecaster from './ScenarioForecaster'
import ServerSim from './ServerSim'
import FlowPlayer from './FlowPlayer'
import ImageViewer from './ImageViewer'
import { asset } from '../../lib/asset'

// Renders one section's content blocks. Each block is a plain object in the
// story data file, e.g. { type: 'p', text: '...' }. Supported types:
//   p, list, quote, callout, code, table, stats, chart, stream, image,
//   diffusion, digits, snake, bars, compare, gallery, forecaster, server

function Table({ head, rows }) {
  return (
    <div className="my-8 overflow-x-auto rounded-2xl border border-white/[0.08]">
      <table className={`w-full border-collapse text-left text-sm ${head.length > 2 ? 'min-w-[520px]' : ''}`}>
        <thead>
          <tr className="bg-white/[0.03]">
            {head.map((h, i) => (
              <th key={i} className={`px-4 py-3 font-mono text-[11px] font-medium tracking-wider text-slate-400 uppercase ${i ? 'text-right' : ''}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-t border-white/[0.06]">
              {row.map((cell, i) => (
                <td key={i} className={`px-4 py-3 ${i ? 'text-right font-mono text-[13px] text-slate-200' : 'text-slate-300'}`}>
                  <RichText>{cell}</RichText>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Simple vertical bar chart, e.g. a score distribution
function Bars({ bars, xLabel, yLabel, caption }) {
  const max = Math.max(...bars.map((b) => b.value))
  return (
    <figure className="my-10">
      <div className="rounded-2xl border border-white/[0.08] bg-panel/70 p-4 sm:p-6">
        {yLabel && <p className="mb-4 font-mono text-[11px] tracking-wider text-slate-400 uppercase">{yLabel}</p>}
        <div className="flex h-48 items-end gap-1 sm:gap-1.5" role="img" aria-label={caption}>
          {bars.map((b, i) => (
            <div key={b.label} className="group relative flex h-full min-w-0 flex-1 flex-col justify-end">
              <span className="mb-1 text-center font-mono text-[10px] text-slate-400 opacity-0 transition group-hover:opacity-100 sm:opacity-100">
                {b.value}
              </span>
              <motion.div
                className={`rounded-t-md ${b.highlight ? 'bg-gradient-to-t from-accent to-accent-soft' : 'bg-accent/40 group-hover:bg-accent/60'}`}
                initial={{ height: 0 }}
                whileInView={{ height: `${(b.value / max) * 100}%` }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, delay: i * 0.03, ease: 'easeOut' }}
              />
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-1 sm:gap-1.5">
          {bars.map((b) => (
            <span key={b.label} className="min-w-0 flex-1 truncate text-center font-mono text-[10px] text-slate-400">
              {b.label}
            </span>
          ))}
        </div>
        {xLabel && <p className="mt-3 text-center font-mono text-[11px] text-slate-400">{xLabel}</p>}
      </div>
      {caption && <figcaption className="mt-3 text-sm leading-relaxed text-slate-400">{caption}</figcaption>}
    </figure>
  )
}

// A row of labelled images, e.g. results from each stage of a project
// cols: optionally force 3 or 4 columns on wider screens (6 items look best in 3)
const GALLERY_COLS = { 3: 'grid-cols-2 sm:grid-cols-3', 4: 'grid-cols-2 sm:grid-cols-4' }

function Gallery({ items, aspect = '1 / 2', caption, cols }) {
  const grid = GALLERY_COLS[cols] ?? (items.length > 3 ? GALLERY_COLS[4] : 'grid-cols-3')
  return (
    <figure className="my-10">
      <div className={`grid gap-3 ${grid}`}>
        {items.map((it) => (
          <div key={it.src} className="min-w-0 overflow-hidden rounded-2xl border border-white/[0.08] bg-panel/70">
            <img src={asset(it.src)} alt={it.alt ?? it.title} loading="lazy" className="w-full bg-black object-cover" style={{ aspectRatio: aspect }} />
            <div className="p-3 sm:p-4">
              {it.value && <p className="text-gradient text-xl font-semibold tracking-tight sm:text-2xl">{it.value}</p>}
              <p className="mt-1 text-xs leading-snug text-slate-300 sm:text-sm">{it.title}</p>
              {it.note && <p className="mt-1 font-mono text-[10px] text-slate-400 sm:text-[11px]">{it.note}</p>}
            </div>
          </div>
        ))}
      </div>
      {caption && <figcaption className="mt-3 text-sm leading-relaxed text-slate-400">{caption}</figcaption>}
    </figure>
  )
}

function Block({ block }) {
  switch (block.type) {
    case 'p':
      return (
        <p className="mt-5 text-[17px] leading-[1.8] text-slate-300 sm:text-lg">
          <RichText>{block.text}</RichText>
        </p>
      )

    case 'list':
      return (
        <ul className="mt-6 space-y-4">
          {block.items.map((item, i) => (
            <li key={i} className="flex gap-4 text-[17px] leading-[1.75] text-slate-300 sm:text-lg">
              <span className="mt-[0.7em] h-1.5 w-1.5 shrink-0 rounded-full bg-accent shadow-[0_0_10px_rgb(23_149_221)]" />
              <span>
                <RichText>{item}</RichText>
              </span>
            </li>
          ))}
        </ul>
      )

    case 'quote':
      return (
        <blockquote className="my-10 border-l-2 border-accent py-1 pl-6 text-2xl leading-snug font-medium tracking-tight text-white">
          <RichText>{block.text}</RichText>
        </blockquote>
      )

    case 'callout':
      return (
        <div className="my-8 rounded-2xl border border-accent/25 bg-accent/[0.06] p-5 text-[15px] leading-relaxed text-slate-300 sm:p-6">
          {block.title && <p className="mb-1 font-medium text-white">{block.title}</p>}
          <RichText>{block.text}</RichText>
        </div>
      )

    case 'code':
      return (
        <div className="my-8 overflow-hidden rounded-2xl border border-white/[0.08] bg-panel">
          <div className="border-b border-white/[0.06] px-4 py-2.5 font-mono text-xs text-slate-400">{block.file}</div>
          <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-relaxed text-slate-300 [font-variant-ligatures:none]">{block.code}</pre>
        </div>
      )

    case 'table':
      return <Table head={block.head} rows={block.rows} />

    case 'stats':
      return (
        <div className={`my-8 grid gap-3 sm:grid-cols-3 ${block.items.length % 2 ? 'grid-cols-1' : 'grid-cols-2'}`}>
          {block.items.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="rounded-2xl border border-white/[0.08] bg-panel/70 p-5"
            >
              <p className="text-gradient text-3xl font-semibold tracking-tight">{s.value}</p>
              <p className="mt-2 text-sm leading-snug text-slate-400">{s.label}</p>
            </motion.div>
          ))}
        </div>
      )

    case 'chart':
      return (
        <LossChart
          data={block.data}
          caption={block.caption}
          {...(block.series && { series: block.series })}
          {...(block.formatX && { formatX: block.formatX })}
          {...(block.xLabel && { xLabel: block.xLabel })}
          {...(block.cap && { cap: block.cap })}
        />
      )

    case 'stream':
      return (
        <div className="my-10">
          <StreamedStory {...block} />
        </div>
      )

    case 'diffusion':
      return (
        <div className="my-10">
          <DiffusionPlayer {...block} />
        </div>
      )

    case 'digits':
      return <DigitStrip {...block} />

    case 'snake':
      return (
        <div className="my-10">
          <SnakePlayer {...block} />
        </div>
      )

    case 'bars':
      return <Bars {...block} />

    case 'compare':
      return (
        <div className="my-10">
          <CompareSlider {...block} />
        </div>
      )

    case 'gallery':
      return <Gallery {...block} />

    case 'viewer':
      return (
        <div className="my-10">
          <ImageViewer {...block} />
        </div>
      )

    case 'forecaster':
      return (
        <div className="my-10">
          <ScenarioForecaster {...block} />
        </div>
      )

    case 'image':
      return (
        <figure className="my-10">
          <img src={asset(block.src)} alt={block.alt} loading="lazy" className="w-full rounded-2xl border border-white/[0.08]" />
          {block.caption && <figcaption className="mt-3 text-sm text-slate-400">{block.caption}</figcaption>}
        </figure>
      )

    default:
      return null
  }
}

// The big visual under a case study's title (anything but a plain image)
export function HeroVisual({ hero }) {
  if (hero.type === 'stream') return <StreamedStory {...hero} />
  if (hero.type === 'diffusion') return <DiffusionPlayer {...hero} />
  if (hero.type === 'flow') return <FlowPlayer {...hero} />
  if (hero.type === 'snake') return <SnakePlayer {...hero} />
  if (hero.type === 'compare') return <CompareSlider {...hero} />
  if (hero.type === 'forecaster') return <ScenarioForecaster {...hero} />
  if (hero.type === 'server') return <ServerSim {...hero} />
  return null
}

export default function StoryBlocks({ blocks }) {
  return blocks.map((b, i) => <Block key={i} block={b} />)
}

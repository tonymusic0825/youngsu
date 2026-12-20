import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { asset } from '../../lib/asset'

// One large image at a time, with thumbnails and previous/next to switch.
// Images show at up to `size` px (their native resolution), never upscaled.
//
// items: [{ src: 'images/...webp', title: 'Shown under the image', alt?: '...' }, ...]

export default function ImageViewer({ items, command, size = 512, listLabel = 'Images', caption }) {
  const [index, setIndex] = useState(0)
  const item = items[index]
  const go = (d) => setIndex((i) => (i + d + items.length) % items.length)

  return (
    <figure className="m-0">
      <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-panel/80 shadow-2xl shadow-black/40">
        {command && (
          <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="ml-2 truncate font-mono text-xs text-slate-400">{command}</span>
          </div>
        )}

        <div
          className="p-4 outline-none sm:p-6"
          tabIndex={0}
          role="region"
          aria-label={`${listLabel}: use the left and right arrow keys to switch`}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') go(1)
            if (e.key === 'ArrowLeft') go(-1)
          }}
        >
          {/* Main image */}
          <div className="relative mx-auto w-full" style={{ maxWidth: size }}>
            <div className="relative aspect-square overflow-hidden rounded-xl border border-white/10 bg-ink">
              <AnimatePresence initial={false}>
                <motion.img
                  key={item.src}
                  src={asset(item.src)}
                  alt={item.alt ?? item.title}
                  className="absolute inset-0 h-full w-full object-cover"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  draggable="false"
                />
              </AnimatePresence>
              <span className="absolute top-2 right-2 rounded-md bg-ink/80 px-2 py-1 font-mono text-[11px] text-slate-200 backdrop-blur">
                {index + 1} / {items.length}
              </span>
            </div>

            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous image"
              className="absolute top-1/2 left-2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-ink/70 text-white backdrop-blur transition hover:border-white/50 hover:bg-ink/90"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next image"
              className="absolute top-1/2 right-2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-ink/70 text-white backdrop-blur transition hover:border-white/50 hover:bg-ink/90"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <p className="mt-4 text-center text-lg text-white" aria-live="polite">
            {item.title}
          </p>

          {/* Thumbnails */}
          <div
            className="mx-auto mt-4 grid gap-2"
            style={{ maxWidth: size, gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
            role="group"
            aria-label={listLabel}
          >
            {items.map((it, i) => (
              <button
                key={it.src}
                type="button"
                onClick={() => setIndex(i)}
                aria-pressed={i === index}
                aria-label={it.title}
                className={`overflow-hidden rounded-lg border transition ${
                  i === index ? 'border-accent shadow-[0_0_18px_-6px_rgb(23_149_221)]' : 'border-white/10 opacity-55 hover:opacity-100'
                }`}
              >
                <img src={asset(it.src)} alt="" className="aspect-square w-full object-cover" draggable="false" />
              </button>
            ))}
          </div>
        </div>
      </div>
      {caption && <figcaption className="mt-3 text-sm leading-relaxed text-slate-400">{caption}</figcaption>}
    </figure>
  )
}

import { useEffect, useRef, useState } from 'react'
import { useInView } from 'motion/react'
import { RotateCcw } from 'lucide-react'

// A terminal window that "generates" a story word by word, like a language
// model sampling tokens. Starts when scrolled into view.
//
// prompt: the opening the model was given (shown in bold), may be ''
// text:   what the model wrote, paragraphs separated by \n\n

const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function StreamedStory({ prompt = '', text, command = 'python sample.py', note, speed = 28 }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })
  // Straight quotes → curly quotes, then split into words (keeping spaces and line breaks)
  const curly = text.replace(/(^|[\s(])"/g, '$1\u201c').replace(/"/g, '\u201d')
  const words = curly.split(/(\s+)/)
  const [count, setCount] = useState(() => (reduceMotion() ? words.length : 0))
  const [run, setRun] = useState(0) // bump to replay

  useEffect(() => {
    if (!inView || reduceMotion()) return
    let i = 0
    const timer = setInterval(() => {
      i += 2 // a word and the space after it
      setCount(Math.min(i, words.length))
      if (i >= words.length) clearInterval(timer)
    }, speed)
    return () => clearInterval(timer)
  }, [inView, run, words.length, speed])

  const done = count >= words.length
  const shown = words.slice(0, count).join('')

  return (
    <div ref={ref} className="overflow-hidden rounded-2xl border border-white/[0.09] bg-panel/80 shadow-2xl shadow-black/40">
      <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
        <span className="ml-2 truncate font-mono text-xs text-slate-400">{command}</span>
        <button
          type="button"
          onClick={() => {
            setCount(0)
            setRun((r) => r + 1)
          }}
          disabled={!done}
          aria-label="Generate again"
          className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-full px-3 font-mono text-xs text-slate-400 transition enabled:hover:bg-white/5 enabled:hover:text-white disabled:opacity-0"
        >
          <RotateCcw size={12} /> replay
        </button>
      </div>

      <div className="px-5 py-5 sm:px-6">
        <p className="font-mono text-xs text-slate-400">
          <span className="text-accent">❯</span> {prompt ? <>prompt: <span className="text-slate-200">"{prompt}"</span></> : 'no prompt'}
        </p>
        {/* Screen readers get the whole story at once */}
        <p className="sr-only">
          {prompt} {curly}
        </p>
        {/* The not-yet-generated words are drawn invisibly, so the box keeps its full height */}
        <div aria-hidden="true" className="mt-4 text-[15px] leading-7 whitespace-pre-line text-slate-300 sm:text-base sm:leading-7">
          {prompt && <strong className="font-semibold text-white">{prompt} </strong>}
          {shown}
          {!done && <span className="caret relative -mr-[0.6em] text-accent-soft">▍</span>}
          <span className="text-transparent select-none">{words.slice(count).join('')}</span>
        </div>
        {note && (
          <p className={`mt-5 font-mono text-[11px] text-slate-400 transition-opacity duration-500 ${done ? 'opacity-100' : 'opacity-0'}`}>
            {note}
          </p>
        )}
      </div>
    </div>
  )
}

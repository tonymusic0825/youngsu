import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Copy, Mail } from 'lucide-react'

// Big email display with "Copy" and "Send email" buttons.
// Copy is handy for people who don't use a desktop mail app,
// where mailto: links just open nothing.
export default function EmailCard({ email }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(email)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard can be blocked (e.g. non-https); fall back to opening the mail app
      window.location.href = `mailto:${email}`
    }
  }

  return (
    <div className="group relative mt-10 max-w-2xl">
      {/* Gradient border glow */}
      <div className="absolute -inset-px rounded-2xl bg-gradient-to-r from-accent/60 via-white/10 to-violet/50 opacity-50 blur-[1px] transition-opacity duration-500 group-hover:opacity-90" />

      <div className="relative flex flex-col gap-5 rounded-2xl border border-white/10 bg-panel/80 p-6 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-[11px] tracking-wider text-slate-500 uppercase">
            <span className="text-emerald-400">●</span> email me directly
          </p>
          <a
            href={`mailto:${email}`}
            className="mt-2 block text-xl font-medium break-all text-white transition hover:text-accent-soft sm:text-2xl"
          >
            {email}
          </a>
        </div>

        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={copy}
            aria-label="Copy email address"
            className="inline-flex w-28 items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-slate-200 transition hover:border-white/25 hover:bg-white/[0.08]"
          >
            <AnimatePresence mode="wait" initial={false}>
              {copied ? (
                <motion.span
                  key="done"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="inline-flex items-center gap-2 text-emerald-300"
                >
                  <Check size={15} /> Copied
                </motion.span>
              ) : (
                <motion.span
                  key="copy"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="inline-flex items-center gap-2"
                >
                  <Copy size={15} /> Copy
                </motion.span>
              )}
            </AnimatePresence>
          </button>
          <a
            href={`mailto:${email}`}
            className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2.5 text-sm font-medium text-white shadow-[0_0_30px_-8px_rgb(23_149_221)] transition hover:bg-accent-soft hover:text-ink"
          >
            <Mail size={15} /> Send email
          </a>
        </div>
      </div>
    </div>
  )
}

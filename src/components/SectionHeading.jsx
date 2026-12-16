import { motion } from 'motion/react'

// "// 01 · featured work" style heading used by each section
export default function SectionHeading({ index, kicker, title, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="mb-12"
    >
      <p className="mb-3 font-mono text-xs tracking-wider text-accent uppercase">
        {'// '}{index} · {kicker}
      </p>
      <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">{title}</h2>
      {children && <p className="mt-4 max-w-2xl text-slate-400">{children}</p>}
    </motion.div>
  )
}

import { useEffect, useState } from 'react'

// Types each word, pauses, deletes it, then moves to the next — like a model
// streaming tokens. Returns the text to show right now.
export function useTypewriter(words, { typeMs = 55, deleteMs = 28, holdMs = 1600 } = {}) {
  const [index, setIndex] = useState(0)
  const [text, setText] = useState('')
  const [deleting, setDeleting] = useState(false)
  // Respect reduced-motion: just show the first word, no animation
  const [reduceMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    if (reduceMotion) return

    const word = words[index % words.length]
    let delay = deleting ? deleteMs : typeMs
    if (!deleting && text === word) delay = holdMs
    if (deleting && text === '') delay = 300

    const timer = setTimeout(() => {
      if (!deleting && text === word) {
        setDeleting(true)
      } else if (deleting && text === '') {
        setDeleting(false)
        setIndex((i) => i + 1)
      } else {
        setText(deleting ? word.slice(0, text.length - 1) : word.slice(0, text.length + 1))
      }
    }, delay)

    return () => clearTimeout(timer)
  }, [text, deleting, index, words, typeMs, deleteMs, holdMs, reduceMotion])

  return reduceMotion ? words[0] : text
}

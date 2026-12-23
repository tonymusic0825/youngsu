import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'

// Dark/light switch. The choice is saved in localStorage; with no saved choice
// the site follows the system setting. index.html applies it before the first
// paint so there is no flash of the wrong theme.

const META = { dark: '#05070d', light: '#f5f7fb' }

function currentTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

function applyTheme(theme, animate = false) {
  const root = document.documentElement
  if (animate) {
    root.classList.add('theme-switching')
    window.setTimeout(() => root.classList.remove('theme-switching'), 350)
  }
  root.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META[theme])
}

export default function ThemeToggle({ className = '' }) {
  const [theme, setTheme] = useState(currentTheme)

  // Follow the system setting until the visitor picks one themselves
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)')
    const onChange = (e) => {
      let saved = null
      try {
        saved = localStorage.getItem('theme')
      } catch {
        /* storage unavailable */
      }
      if (saved) return
      const next = e.matches ? 'light' : 'dark'
      applyTheme(next, true)
      setTheme(next)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark'
    applyTheme(next, true)
    setTheme(next)
    try {
      localStorage.setItem('theme', next)
    } catch {
      /* storage unavailable: the choice lasts for this visit */
    }
  }

  const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={`inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/5 hover:text-white ${className}`}
    >
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
}

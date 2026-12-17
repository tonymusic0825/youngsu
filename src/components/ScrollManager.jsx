import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'

// Runs only when you move to a different PAGE (e.g. a project → home):
// jumps to the #section in the address if there is one (like "All projects"
// → /#projects), otherwise starts at the top.
//
// Links within the same page (About / Work / Contact in the navbar) are left
// to the browser, so they keep their smooth scroll.
export default function ScrollManager() {
  const { pathname, hash } = useLocation()
  const lastPath = useRef(null)

  useEffect(() => {
    const samePage = lastPath.current === pathname
    lastPath.current = pathname
    if (samePage) return

    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'instant' })
      return
    }
    // The section may not exist until the new page has rendered, so retry briefly
    let tries = 0
    let timer
    const go = () => {
      const el = document.getElementById(hash.slice(1))
      if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' })
      else if (tries++ < 20) timer = setTimeout(go, 50)
    }
    go()
    return () => clearTimeout(timer)
  }, [pathname, hash])

  return null
}

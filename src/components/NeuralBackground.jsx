import { useEffect, useRef } from 'react'

// Animated "neural network": drifting nodes, connections between nearby nodes,
// signal pulses travelling along connections, and nodes that light up and
// reach toward your cursor.
//
// Plain <canvas> + requestAnimationFrame — no libraries.
// Pauses when scrolled out of view or when the tab is hidden, and draws a
// single still frame for visitors who prefer reduced motion.

const ACCENT = [23, 149, 221] // #1795DD
const CYAN = [92, 200, 255]
const VIOLET = [139, 124, 255]

const LINK_DIST = 150 // max distance for a connection
const MOUSE_DIST = 200 // cursor influence radius

const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`

export default function NeuralBackground({ className = '' }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let width = 0
    let height = 0
    let nodes = []
    let pulses = []
    let frame = 0
    let running = false
    let visible = true
    const mouse = { x: -9999, y: -9999, active: false }

    function resize() {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = rect.width
      height = rect.height
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // Node count scales with area so phones aren't overloaded
      const count = Math.min(120, Math.max(36, Math.round((width * height) / 13000)))
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25,
        r: Math.random() * 1.4 + 0.8,
        glow: 0, // 0..1, raised by cursor and incoming pulses
      }))
      pulses = []
      if (!running) draw()
    }

    function spawnPulse() {
      // Pick a random node and send a signal to one of its neighbours
      const a = nodes[(Math.random() * nodes.length) | 0]
      const near = nodes.filter((b) => b !== a && Math.hypot(a.x - b.x, a.y - b.y) < LINK_DIST)
      if (!near.length) return
      const b = near[(Math.random() * near.length) | 0]
      pulses.push({ a, b, t: 0, speed: 0.012 + Math.random() * 0.016, color: Math.random() < 0.3 ? VIOLET : CYAN })
    }

    function step() {
      for (const n of nodes) {
        n.x += n.vx
        n.y += n.vy
        // Wrap around the edges for a seamless field
        if (n.x < -20) n.x = width + 20
        if (n.x > width + 20) n.x = -20
        if (n.y < -20) n.y = height + 20
        if (n.y > height + 20) n.y = -20

        const d = Math.hypot(n.x - mouse.x, n.y - mouse.y)
        const target = mouse.active && d < MOUSE_DIST ? 1 - d / MOUSE_DIST : 0
        n.glow += (target - n.glow) * 0.08
      }

      if (Math.random() < 0.18 && pulses.length < 28) spawnPulse()
      for (const p of pulses) {
        p.t += p.speed
        if (p.t >= 1) p.b.glow = Math.min(1, p.b.glow + 0.6) // the receiving node "fires"
      }
      pulses = pulses.filter((p) => p.t < 1)
    }

    function draw() {
      ctx.clearRect(0, 0, width, height)

      // Connections
      ctx.lineWidth = 1
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j]
          const dx = a.x - b.x
          const dy = a.y - b.y
          const d2 = dx * dx + dy * dy
          if (d2 > LINK_DIST * LINK_DIST) continue
          const fade = 1 - Math.sqrt(d2) / LINK_DIST
          const boost = Math.max(a.glow, b.glow)
          ctx.strokeStyle = rgba(ACCENT, fade * (0.22 + boost * 0.5))
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.stroke()
        }
      }

      // Lines reaching toward the cursor
      if (mouse.active) {
        for (const n of nodes) {
          if (n.glow < 0.05) continue
          ctx.strokeStyle = rgba(CYAN, n.glow * 0.35)
          ctx.beginPath()
          ctx.moveTo(n.x, n.y)
          ctx.lineTo(mouse.x, mouse.y)
          ctx.stroke()
        }
      }

      // Signal pulses
      for (const p of pulses) {
        const x = p.a.x + (p.b.x - p.a.x) * p.t
        const y = p.a.y + (p.b.y - p.a.y) * p.t
        const g = ctx.createRadialGradient(x, y, 0, x, y, 7)
        g.addColorStop(0, rgba(p.color, 0.95))
        g.addColorStop(1, rgba(p.color, 0))
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(x, y, 7, 0, Math.PI * 2)
        ctx.fill()
      }

      // Nodes
      for (const n of nodes) {
        if (n.glow > 0.05) {
          ctx.fillStyle = rgba(CYAN, n.glow * 0.25)
          ctx.beginPath()
          ctx.arc(n.x, n.y, n.r + 6 * n.glow, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.fillStyle = rgba(n.glow > 0.05 ? CYAN : ACCENT, 0.55 + n.glow * 0.45)
        ctx.beginPath()
        ctx.arc(n.x, n.y, n.r + n.glow, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    function loop() {
      if (!running) return
      step()
      draw()
      frame = requestAnimationFrame(loop)
    }

    function start() {
      if (running || reduceMotion || !visible || document.hidden) return
      running = true
      frame = requestAnimationFrame(loop)
    }

    function stop() {
      running = false
      cancelAnimationFrame(frame)
    }

    // Track the cursor relative to the canvas (listen on window so the
    // content layered on top of the canvas doesn't block it)
    function onPointerMove(e) {
      const rect = canvas.getBoundingClientRect()
      mouse.x = e.clientX - rect.left
      mouse.y = e.clientY - rect.top
      mouse.active = mouse.y >= 0 && mouse.y <= rect.height
    }
    function onPointerLeave() {
      mouse.active = false
    }
    function onVisibility() {
      if (document.hidden) stop()
      else start()
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) start()
      else stop()
    })
    io.observe(canvas)

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onPointerLeave)
    document.addEventListener('visibilitychange', onVisibility)

    resize()
    start()

    return () => {
      stop()
      resizeObserver.disconnect()
      io.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      document.documentElement.removeEventListener('pointerleave', onPointerLeave)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" className={`block h-full w-full ${className}`} />
}

import { useEffect, useRef } from 'react'
import { toggleSnow, useSnowOn, weather } from '../snow'

const COLUMN = 4
const MAX_FLAKES = 130
const FRAME_MS = 1000 / 40

interface Flake { x: number; y: number; size: number; speed: number; phase: number }

/** Square snowflakes that fall over the page and slowly pile up along the bottom of the window. */
export function Snow() {
  const on = useSnowOn()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    document.documentElement.classList.toggle('snowy', on)
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!on || !canvas || !ctx) return

    let width = 0
    let height = 0
    let flakes: Flake[] = []
    let pile: number[] = []
    let frame = 0
    let last = 0
    let gust = 0

    const flake = (y: number): Flake => {
      const size = 2 + Math.floor(Math.random() * 3)
      return { x: Math.random() * width, y, size, speed: 18 + size * 11 + Math.random() * 14, phase: Math.random() * 6.3 }
    }
    // Gentle drifts, so a full pile is not a flat line.
    const limit = (i: number) => 20 + 7 * Math.sin(i / 17) + 4 * Math.sin(i / 6)

    function resize() {
      const ratio = window.devicePixelRatio || 1
      width = window.innerWidth
      height = window.innerHeight
      canvas!.width = width * ratio
      canvas!.height = height * ratio
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0)
      const columns = Math.ceil(width / COLUMN)
      pile = Array.from({ length: columns }, (_, i) => pile[i] ?? limit(i) * 0.35)
      const count = Math.min(MAX_FLAKES, Math.round((width * height) / 9000))
      flakes = Array.from({ length: count }, (_, i) => flakes[i] ?? flake(Math.random() * height))
    }

    function settle(x: number, size: number) {
      let i = Math.min(pile.length - 1, Math.max(0, Math.floor(x / COLUMN)))
      // Snow rolls into the lower neighbouring column.
      if ((pile[i - 1] ?? Infinity) < pile[i]) i--
      else if ((pile[i + 1] ?? Infinity) < pile[i]) i++
      pile[i] = Math.min(limit(i), pile[i] + size)
    }

    function draw(now: number) {
      frame = requestAnimationFrame(draw)
      if (now - last < FRAME_MS) return
      const seconds = Math.min(0.1, (now - last) / 1000)
      last = now
      // Ease in and out of a blizzard instead of switching at once.
      gust += ((weather.blizzard ? 1 : 0) - gust) * Math.min(1, seconds * 3)
      ctx!.clearRect(0, 0, width, height)
      ctx!.fillStyle = '#fff'
      flakes.forEach((f, i) => {
        f.y += f.speed * seconds * (1 + gust * 3)
        f.x += Math.sin(now / 1400 + f.phase) * 14 * seconds + gust * f.speed * 7 * seconds
        if (f.x > width) f.x -= width
        const ground = height - (pile[Math.floor(f.x / COLUMN)] ?? 0)
        if (f.y >= ground) {
          settle(f.x, f.size)
          flakes[i] = flake(-5)
        } else ctx!.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size)
      })
      pile.forEach((depth, i) => {
        const top = height - Math.round(depth / 2) * 2
        ctx!.fillStyle = '#fff'
        ctx!.fillRect(i * COLUMN, top, COLUMN, height - top)
        ctx!.fillStyle = '#a9cde3'
        ctx!.fillRect(i * COLUMN, top - 2, COLUMN, 2)
      })
    }

    resize()
    window.addEventListener('resize', resize)
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [on])

  return on && <canvas ref={canvasRef} className="snow" aria-hidden="true" />
}

export function SnowToggle() {
  const on = useSnowOn()
  return <button type="button" className="link" onClick={toggleSnow}>{on ? 'Stop snow' : 'Let it snow'}</button>
}

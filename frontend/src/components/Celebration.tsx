import type { CSSProperties } from 'react'

/** Repeatable scatter from 0 to 1, so rendering stays pure. */
const scatter = (n: number) => Math.abs(Math.sin(n * 127.1) * 43758.5453) % 1

const COLUMNS = 8
const ROWS = 2
const TRIANGLES = ['polygon(0 0, 101% 0, 0 101%)', 'polygon(101% 0, 101% 101%, 0 101%)']
const SHARDS = Array.from({ length: COLUMNS * ROWS * 2 }, (_, i) => {
  const cell = Math.floor(i / 2)
  const column = cell % COLUMNS
  const row = Math.floor(cell / COLUMNS)
  return {
    left: `${(column * 100) / COLUMNS}%`,
    top: `${(row * 100) / ROWS}%`,
    width: `${100 / COLUMNS}%`,
    height: `${100 / ROWS}%`,
    clipPath: TRIANGLES[i % 2],
    '--x': `${Math.round((column - COLUMNS / 2 + 0.5) * 14 + (scatter(i) - 0.5) * 50)}px`,
    '--y': `${Math.round(190 + scatter(i + 40) * 150)}px`,
    '--turn': `${Math.round((scatter(i + 80) - 0.5) * 520)}deg`,
    '--wait': `${Math.round(620 + scatter(i + 120) * 260)}ms`,
  } as CSSProperties
})

const CONFETTI = Array.from({ length: 48 }, (_, i) => ({
  background: ['#f7c948', '#fff', '#2f8f5b', '#8fd0f2', '#ff8d9d'][i % 5],
  '--x': `${Math.round((scatter(i + 200) - 0.5) * 560)}px`,
  '--up': `${Math.round(-60 - scatter(i + 300) * 150)}px`,
  '--y': `${Math.round(120 + scatter(i + 400) * 200)}px`,
  '--turn': `${Math.round((scatter(i + 500) - 0.5) * 900)}deg`,
  '--wait': `${Math.round(760 + scatter(i + 600) * 180)}ms`,
}) as CSSProperties)

/** The bar over a name shakes, cracks and drops away, then confetti goes up. */
export function Shatter() {
  return (
    <span className="shatter" aria-hidden="true">
      <span className="shatter-bar">{SHARDS.map((style, i) => <i key={i} style={style} />)}</span>
      <span className="confetti">{CONFETTI.map((style, i) => <i key={i} style={style} />)}</span>
    </span>
  )
}

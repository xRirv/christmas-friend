import { useEffect, useState } from 'react'
import { setBlizzard } from '../snow'

const MAX_SLIPS = 8

/** Name slips that get covered and change places while the draw runs. */
export function Shuffle({ names }: { names: string[] }) {
  const slips = names.slice(0, MAX_SLIPS)
  const [order, setOrder] = useState(() => slips.map((_, i) => i))
  const [covered, setCovered] = useState(false)

  useEffect(() => {
    setBlizzard(true)
    const timer = setInterval(() => {
      setCovered(true)
      setOrder((old) => {
        const next = [...old]
        for (let i = next.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1))
          ;[next[i], next[j]] = [next[j], next[i]]
        }
        return next
      })
    }, 420)
    return () => {
      clearInterval(timer)
      setBlizzard(false)
    }
  }, [])

  return (
    <div className={covered ? 'slips is-covered' : 'slips'} style={{ height: `${Math.ceil(slips.length / 2) * 3.25}rem` }} aria-hidden="true">
      {slips.map((name, i) => {
        const place = order[i] ?? i
        return (
          <span key={i} style={{ transform: `translate(${(place % 2) * 100}%, ${Math.floor(place / 2) * 3.25}rem)` }}>
            <b>{name}</b>
          </span>
        )
      })}
    </div>
  )
}

import { useSyncExternalStore } from 'react'

const KEY = 'christmas-friend.snow'
const listeners = new Set<() => void>()

function initial(): boolean {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved) return saved === 'on'
  } catch { /* Storage can be blocked; fall through to the default. */ }
  return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

let on = initial()

/** Read on every frame by the snow canvas: a draw whips the snow up. */
export const weather = { blizzard: false }
export const setBlizzard = (blizzard: boolean) => { weather.blizzard = blizzard }

export function toggleSnow() {
  on = !on
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch { /* The choice still applies until the page is closed. */ }
  listeners.forEach((notify) => notify())
}

export const useSnowOn = () => useSyncExternalStore(
  (notify) => { listeners.add(notify); return () => listeners.delete(notify) },
  () => on,
)

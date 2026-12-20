import { useState } from 'react'
import { Redacted } from './ui'

const PEOPLE = ['Priya', 'Farhan', 'Meera', 'Ravi', 'Asha', 'Dev']

/** One random loop through everyone, like the real draw: each person gives to the next. */
function drawLoop(): Map<string, string> {
  const order = [...PEOPLE]
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return new Map(order.map((name, i) => [name, order[(i + 1) % order.length]]))
}

/** A draw visitors can try before signing in. Runs in the browser with made-up people. */
export function DrawDemo() {
  const [pairs, setPairs] = useState(drawLoop)
  const [round, setRound] = useState(0)
  const [viewer, setViewer] = useState(PEOPLE[0])
  return (
    <section className="demo" aria-label="Try a sample draw">
      <p className="demo-caption">A sample draw. Pick a person to see what they see.</p>
      <table>
        <thead><tr><th scope="col">Name</th><th scope="col">Is gifting</th></tr></thead>
        <tbody key={round} className={round > 0 ? 'is-drawn' : undefined}>
          {PEOPLE.map((name) => (
            <tr key={name} className={name === viewer ? 'is-viewer' : undefined}>
              <th scope="row">
                <button type="button" aria-pressed={name === viewer} onClick={() => setViewer(name)}>{name}</button>
              </th>
              <td>{name === viewer ? pairs.get(name) : <Redacted />}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="demo-foot">
        <p aria-live="polite">{viewer} is gifting {pairs.get(viewer)}.</p>
        <button type="button" className="link" onClick={() => { setPairs(drawLoop()); setRound(round + 1) }}>Draw again</button>
      </div>
    </section>
  )
}

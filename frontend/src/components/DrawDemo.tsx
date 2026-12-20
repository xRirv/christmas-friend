import { useState } from 'react'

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
  const [viewer, setViewer] = useState<string | null>(null)

  function drawAgain() {
    setPairs(drawLoop())
    setRound(round + 1)
    setViewer(null)
  }

  return (
    <section className="demo" aria-label="Try a sample draw">
      <p className="demo-caption">A sample draw. Click the ice to see who someone got.</p>
      <table>
        <thead><tr><th scope="col">Name</th><th scope="col">Is gifting</th></tr></thead>
        <tbody key={round} className={round > 0 ? 'is-drawn' : undefined}>
          {PEOPLE.map((name) => {
            const melted = name === viewer
            return (
              <tr key={name} className={melted ? 'is-viewer' : undefined}>
                <th scope="row">{name}</th>
                <td>
                  <button type="button" className="ice-button" onClick={() => setViewer(melted ? null : name)}
                    aria-label={melted ? `${name} is gifting ${pairs.get(name)}. Freeze again` : `Melt the ice to see who ${name} is gifting`}>
                    {melted && <span className="thawed">{pairs.get(name)}</span>}
                    <span className={melted ? 'redacted is-melting' : 'redacted'} />
                    {melted && <span className="steam"><i /><i /><i /><i /><i /><i /></span>}
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div className="demo-foot">
        <p aria-live="polite">{viewer ? `${viewer} only sees ${pairs.get(viewer)}.` : 'Everyone’s match is on ice.'}</p>
        <button type="button" className="link" onClick={drawAgain}>Draw again</button>
      </div>
    </section>
  )
}

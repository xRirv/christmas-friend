import type { CSSProperties } from 'react'
import { PixelArt } from './PixelArt'

/** Places something on the village picture, in its own pixels (480 by 130). */
const at = (x: number, y: number) => ({ left: `${(x / 480) * 100}%`, top: `${(y / 130) * 100}%` }) as CSSProperties

const CHIMNEYS = [[64, 63], [120, 58], [174, 63], [208, 54], [292, 54], [320, 66], [394, 57], [452, 64]]

/** The town at the foot of every signed-in page. Purely decorative. */
export function Village() {
  return (
    <div className="village" aria-hidden="true">
      <div className="clouds" />
      <div className="sleigh">
        <PixelArt name="sleigh" size={3} />
      </div>
      <div className="village-ground" />
      <div className="village-art">
        <img src="/village.svg" alt="" width={1920} height={520} />
        <img src="/village-lights.svg" alt="" width={1920} height={520} className="village-lights" />
        {CHIMNEYS.map(([x, y], i) => (
          <span key={x} className="smoke" style={{ ...at(x, y), '--wait': `${i * -0.7}s` } as CSSProperties}><i /><i /><i /></span>
        ))}
        <span className="skater" style={at(196, 103.5)}>
          <PixelArt name="skater" size={4} colours={{ H: '#d4213d', T: '#2a6f97' }} />
        </span>
        <span className="skater skater-late" style={at(236, 105)}>
          <PixelArt name="skater" size={4} colours={{ H: '#f7c948', T: '#d4213d', C: '#9a6240' }} />
        </span>
      </div>
    </div>
  )
}

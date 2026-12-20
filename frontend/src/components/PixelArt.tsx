const COLOURS: Record<string, string> = {
  r: '#d4213d', d: '#9c1029', w: '#ffffff', s: '#bcd8ea', g: '#2f8f5b', h: '#1c6640',
  b: '#7a4a2b', k: '#10243a', o: '#f08a24', y: '#f7c948',
}

/** One character per pixel; a dot is transparent. */
const SPRITES = {
  hat: [
    '........ww.',
    '.......wwww',
    '....rrrwwww',
    '...rrrrrww.',
    '..rrrrrrd..',
    '.rrrrrrrd..',
    '.rrrrrrrdd.',
    'wwwwwwwwwww',
    'wwwwwwwwwss',
  ],
  cane: [
    '.rrww..',
    'rrwwrr.',
    'ww..rr.',
    'rr..ww.',
    '....ww.',
    '....rr.',
    '....rr.',
    '....ww.',
    '....ww.',
    '....rr.',
    '....rr.',
    '....ww.',
    '....ww.',
    '....rr.',
  ],
  tree: [
    '......y......',
    '.....yyy.....',
    '......g......',
    '.....ggg.....',
    '....wwggh....',
    '...ggggghh...',
    '.....ggg.....',
    '....ggggh....',
    '...wwwgghh...',
    '..gggrggghh..',
    '....ggggh....',
    '...ggggghh...',
    '..wwwwgggyh..',
    '.ggggggggghh.',
    'ggrgggggggghh',
    '.....bbb.....',
  ],
  snowman: [
    '....kkkk....',
    '....kkkk....',
    '..kkkkkkkk..',
    '...wwwwww...',
    '..wwkwwkww..',
    '..wwwwoooo..',
    '..wwwwwwss..',
    '...gggggg...',
    '..wwwwwggw..',
    '.wwwwkwggws.',
    '.wwwwwwwwss.',
    '.wwwwkwwwss.',
    '.wwwwwwwsss.',
    '..wwwwwsss..',
  ],
  gift: [
    '..yy....yy..',
    '.y..y..y..y.',
    '..yyyyyyyy..',
    'rrrrryyrrrrr',
    'rrrrryyrrrrr',
    'dddddyyddddd',
    '.rrrryyrrrd.',
    '.rrrryyrrrd.',
    '.rrrryyrrrd.',
    '.rrrryyrrrd.',
  ],
}

/** Decorative sprite. `size` is the width of one pixel, so whole numbers stay sharp. */
export function PixelArt({ name, size = 3, className = '' }: { name: keyof typeof SPRITES; size?: number; className?: string }) {
  const rows = SPRITES[name]
  const width = rows[0].length
  return (
    <svg className={`pixel-art ${className}`} width={width * size} height={rows.length * size}
      viewBox={`0 0 ${width} ${rows.length}`} shapeRendering="crispEdges" aria-hidden="true">
      {rows.flatMap((row, y) => [...row].map((c, x) => c !== '.' && (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={COLOURS[c]} />
      )))}
    </svg>
  )
}

/** The wordmark, with a Santa hat on the C. */
export function Brand() {
  return <><PixelArt name="hat" size={2} className="brand-hat" />Christmas Friend</>
}

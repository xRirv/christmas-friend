const COLOURS: Record<string, string> = {
  r: '#d4213d', d: '#9c1029', w: '#ffffff', s: '#bcd8ea', g: '#2f8f5b', h: '#1c6640',
  b: '#7a4a2b', k: '#10243a', o: '#f08a24', y: '#f7c948',
  i: '#8fbdd8', n: '#12304f', x: '#4d2c18',
  // Capitals are the parts of a person that `colours` can change: hat, top and skin.
  H: '#d4213d', T: '#2a6f97', C: '#eebb92',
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
  igloo: [
    '........wwwwww........',
    '......wwwwwwwwww......',
    '....wwwwwiwwwwwwss....',
    '...wwwwwwiwwwwwwwss...',
    '..iiiiiiiiiiiiiiiiii..',
    '..wwwwiwwwwwwiwwwwss..',
    '.wwwwwiwwwkkkkkwwwsss.',
    '.iiiiiiiikkkkkkkiiiii.',
    'wwwiwwwwwkkkkkkkwwwsss',
    'wwwiwwwwwkkkkkkkwwwsss',
    'iiiiiiiiikkkookkiiiiii',
    'wwwwwwiwwkkoyyokwwssss',
  ],
  sitter: [
    '...w......',
    '..HHHH....',
    '.HHHHHH...',
    '.wwwwww...',
    '..xCkC....',
    '..xCCC....',
    '.TTTTTT...',
    '.TTTTTCCC.',
    '.TTTTT....',
    '.nnnnnnnn.',
    '.bbbbb.nn.',
    '.xxxxx.kkk',
  ],
  friend: [
    '...ww...',
    '..HHHH..',
    '.HHHHHH.',
    '.wwwwww.',
    '..kCCk..',
    '..CCCC..',
    '.TTTTTT.',
    'TTTTTTTT',
    'CTTTTTTC',
    '.nnnnnn.',
    '.nnnnnn.',
  ],
  fire: [
    '......o......',
    '.....oo......',
    '.....ooo..o..',
    '..o..oyoo....',
    '....ooyyo....',
    '...ooyyyoo...',
    '...oyyyyyo...',
    '..ooyywyyoo..',
    '..ooywwwyoo..',
    '...oywwwyo...',
    '.bbbbbbbbbbb.',
    '..xbbbbbbbx..',
    'xxx..xxx..xxx',
  ],
  fisher: [
    '..HHH...........',
    '.HHHHH.....xxx..',
    '.wwwww....x..k..',
    '..CCk....x...k..',
    '..CCC...x....k..',
    '.TTTTT.x.....k..',
    '.TTTTCC......k..',
    '.TTTT........k..',
    '.nnnnnn......k..',
    '.xx..nn....wwwww',
    '.xx..nn...wkkkkk',
  ],
  lake: [
    '......iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii......',
    '...iiiiiiiiiiiiwwwwwiiiiiiiiiiiiiiiiiiiiiii...',
    'iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiwwwwwwwiiiiiiiii',
    '..iiiiiiiiwwwwiiiiiiiiiiiiiiiiiiiiiiiiiiiiii..',
    '......iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii......',
  ],
}

interface PixelArtProps {
  name: keyof typeof SPRITES
  size?: number
  className?: string
  colours?: Partial<Record<'H' | 'T' | 'C', string>>
  flip?: boolean
}

/** Decorative sprite. `size` is the width of one pixel, so whole numbers stay sharp. */
export function PixelArt({ name, size = 3, className = '', colours, flip = false }: PixelArtProps) {
  const palette: Record<string, string> = { ...COLOURS, ...colours }
  const rows = SPRITES[name]
  const width = rows[0].length
  return (
    <svg className={`pixel-art ${className}`} width={width * size} height={rows.length * size}
      viewBox={`0 0 ${width} ${rows.length}`} shapeRendering="crispEdges" aria-hidden="true">
      {rows.flatMap((row, y) => [...row].map((c, x) => c !== '.' && (
        <rect key={`${x}-${y}`} x={flip ? width - 1 - x : x} y={y} width="1" height="1" fill={palette[c]} />
      )))}
    </svg>
  )
}

/** The wordmark, with a Santa hat on the C. */
export function Brand() {
  return <><PixelArt name="hat" size={2} className="brand-hat" />Christmas Friend</>
}

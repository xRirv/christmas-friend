const COLOURS: Record<string, string> = {
  r: '#d4213d', d: '#9c1029', w: '#ffffff', s: '#bcd8ea', g: '#2f8f5b', h: '#1c6640',
  b: '#7a4a2b', k: '#10243a', o: '#f08a24', y: '#f7c948',
  i: '#8fbdd8', n: '#12304f', x: '#4d2c18',
  // Capitals are the parts of a person that `colours` can change: hat, top and skin.
  H: '#d4213d', T: '#2a6f97', C: '#eebb92',
}

/** One character per pixel; a dot is transparent. */
const SPRITES = {
  skater: [
    '...w...',
    '..HHH..',
    '.HHHHH.',
    '.wwwww.',
    '..CCk..',
    '..CCC..',
    '.TTTTT.',
    'TTTTTCC',
    'C.TTT..',
    '..nnn..',
    '..n.nn.',
    '.nn..n.',
    '.xx..xx',
    'kkk.kkk',
  ],
  sleigh: [
    '......................................x..x......x..x....',
    '.....ww...............................xx.x......xx.x....',
    '....rrrw...............................xxx.......xxx....',
    '....wwww................................bbb.......bbb...',
    'y...CCkC................................bbbr......bbr...',
    'yy.wwwwrr.............................bbbb......bbbb....',
    'rryrrrrrrCC...k.k.k.k.k.k.k.k.k.bbbbbbbb..bbbbbbbb......',
    'rrrrrrrrrr.kkk.k.k.k.k.k.k.k.k.kbbbbbbb.kkbbbbbbb.......',
    'rrrrrrrrrrr.....................bbbbbbb...bbbbbbb.......',
    '.rrrrrrrrr.....................bb.....bb.bb.....bb......',
    '..y....y......................bb......b.bb......b.......',
    'yyyyyyyyyyyy............................................',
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

/** The wordmark: a large C wearing a tilted Santa hat. */
export function Brand() {
  return (
    <>
      <svg className="brand-hat" viewBox="0 0 34 26" width="34" height="26" aria-hidden="true">
        <path fill="#d4213d" d="M4 19C5 9 12 2.500 20 3c4.500.3 7.500 3 9 7.500l-3.500 1.200c-1-2-2.300-3-4-3 2.500 3 3.500 6.500 3.500 10.300z" />
        <path fill="#9c1029" d="M21.500 8.700c2.500 3 3.500 6.500 3.500 10.300h-4c.2-4-.8-7.500-3-10.500 1-.4 2.300-.3 3.500.2z" />
        <rect x="1" y="17" width="27" height="7" rx="3.500" fill="#fff" />
        <circle cx="28.500" cy="12.500" r="4" fill="#fff" />
      </svg>
      <span className="brand-c">C</span>hristmas Friend
    </>
  )
}

const PATHS = {
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  wallet: 'M4 7h15v12H4zM4 7l11-3v3M15 13h4',
  people: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-3.500 2.500-6 6-6s6 2.500 6 6M16 4.500a3.500 3.500 0 0 1 0 6M18 14.500c2 .8 3 2.800 3 5.500',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
  shuffle: 'M4 7h3l9 10h4M4 17h3l2.500-2.800M13.500 9.800 16 7h4M17.500 4.500 20 7l-2.500 2.500M17.500 14.500 20 17l-2.500 2.500',
  list: 'M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  check: 'M5 12.500 10 17l9-10',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  back: 'M19 12H5M11 6l-6 6 6 6',
  eyeOff: 'M4 4l16 16M10 5.300A9.500 9.500 0 0 1 12 5c5 0 8 4 9.500 7a15 15 0 0 1-2.700 3.700M6.500 7A14.500 14.500 0 0 0 2.500 12c1.500 3 4.500 7 9.500 7a9 9 0 0 0 4.500-1.200',
  gift: 'M5 12h14v8H5zM4 8h16v4H4zM12 8v12M12 8c-2.500 0-5-.8-5-2.700S10.500 3 12 8c1.500-5 5-4.600 5-2.700S14.500 8 12 8z',
} as const

export function Icon({ name, size = 18 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}

export function Logo() {
  return (
    <span className="logo">
      <span className="logo-mark"><Icon name="gift" size={18} /></span>Christmas Friend
    </span>
  )
}

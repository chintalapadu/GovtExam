const paths = {
  papers: 'M7 3h8l4 4v14H7zM15 3v4h4M4 7v14M10 12h6M10 16h6',
  redo: 'M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5',
  bookmark: 'M7 4h10v16l-5-4-5 4z',
  chart: 'M4 20h16M7 16v-5M12 16V6M17 16v-8',
  look: 'M12 3a9 9 0 1 0 0 18c1.6 0 2.2-1 2-2.2-.3-1.6.6-2.8 2.2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10zM7.5 12h.01M10 7.7h.01M15 7.7h.01',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  search: 'M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM16 16l4 4',
  filter: 'M4 7h16M7 12h10M10 17h4',
  close: 'M6 6l12 12M18 6L6 18',
  tick: 'M5 12.5l4.5 4.5L19 7.5',
  pause: 'M9 6v12M15 6v12',
  play: 'M8 5l11 7-11 7z',
}

export default function Icon({ name, filled }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  )
}

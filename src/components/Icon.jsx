const paths = {
  papers: 'M7 3h8l4 4v14H7zM15 3v4h4M4 7v14M10 12h6M10 16h6',
  redo: 'M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5',
  bookmark: 'M7 4h10v16l-5-4-5 4z',
  chart: 'M4 20h16M7 16v-5M12 16V6M17 16v-8',
  moon: 'M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  search: 'M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM16 16l4 4',
  clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2',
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

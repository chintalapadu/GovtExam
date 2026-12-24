// Look of the app: mode, colour theme and text size. The colours are in themes.css.
// The first paint is handled by the small script in index.html, which reads the same prefs.

export const MODES = [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']]
export const PALETTES = [
  ['ink', 'Blue ink'],
  ['paper', 'Warm paper'],
  ['teal', 'Teal'],
  ['plum', 'Plum'],
  ['grey', 'Plain grey'],
  ['contrast', 'High contrast'],
]
export const SIZES = [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large'], ['xlarge', 'Extra large']]

const pick = (options, value, fallback) => (options.some(([id]) => id === value) ? value : fallback)

/** Fills in and repairs saved prefs. Older versions saved { theme: 'auto' | 'light' | 'dark', large: true | false }. */
export function readPrefs(raw) {
  const { theme, large, ...p } = raw || {}
  return {
    lang: 'both',
    ...p,
    mode: pick(MODES, p.mode ?? theme, 'auto'),
    palette: pick(PALETTES, p.palette, 'ink'),
    size: pick(SIZES, p.size, large ? 'large' : 'normal'),
  }
}

const system = window.matchMedia('(prefers-color-scheme: dark)')

/** Puts the look on the page. Returns a function that stops following the device setting. */
export function applyLook({ mode, palette, size }) {
  const root = document.documentElement
  const paint = () => {
    root.dataset.mode = mode === 'auto' ? (system.matches ? 'dark' : 'light') : mode
    root.dataset.palette = palette
    root.dataset.size = size
    // The browser bar matches the page header.
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--paper').trim()
  }
  paint()
  system.addEventListener('change', paint)
  return () => system.removeEventListener('change', paint)
}

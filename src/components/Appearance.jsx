import { Choice, Dialog } from './Bits.jsx'
import Icon from './Icon.jsx'
import { MODES, PALETTES, SIZES } from '../lib/look.js'
import { setPrefs, useStore } from '../lib/store.js'

/** A tiny answer sheet in the real colours of a theme: light half, dark half. */
const swatch = (palette) => (
  <span className="swatch" aria-hidden="true">
    {['light', 'dark'].map((mode) => (
      <span key={mode} data-palette={palette} data-mode={mode}>
        <span className="sw-card"><i className="on" /><i /><b /></span>
      </span>
    ))}
  </span>
)

export default function Appearance({ onClose }) {
  const { mode, palette, size } = useStore((s) => s.prefs)
  return (
    <Dialog title="Appearance" className="look" onClose={onClose}>
      <button className="icon-btn look-close" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
      <Choice label="Mode" className="even" options={MODES} value={mode} onPick={(v) => setPrefs({ mode: v })} />
      <Choice label="Colour theme" className="themes" options={PALETTES} value={palette} picture={swatch}
        onPick={(v) => setPrefs({ palette: v })} />
      <Choice label="Text size" className="even sizes" options={SIZES} value={size} onPick={(v) => setPrefs({ size: v })} />
    </Dialog>
  )
}

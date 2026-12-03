import katex from 'katex'
import 'katex/dist/katex.min.css'

/** Text with formulas between $ signs. */
export default function MathText({ text }) {
  return text.split('$').map((part, i) => (i % 2
    ? <span key={i} dangerouslySetInnerHTML={{ __html: katex.renderToString(part, { throwOnError: false }) }} />
    : part))
}

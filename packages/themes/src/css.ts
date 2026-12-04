import { LINE_LENGTHS, type ColorMode, type LineLength, type Paper } from './papers'

export interface PaperPrefs {
  textSize: number
  lineLength: LineLength
  fontStack: string
}

function checkIcon(color: string): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='${color}' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'><path d='M20 6 9 17l-5-5'/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

export function paperVars(paper: Paper, mode: ColorMode, prefs: PaperPrefs): Record<string, string> {
  const c = paper[mode]
  const size = Math.round(prefs.textSize * paper.sizeFactor * 10) / 10
  return {
    '--pp-canvas': c.canvas,
    '--pp-ink': c.ink,
    '--pp-mark': c.mark,
    '--pp-rule': c.rule,
    '--pp-code-bg': c.codeBg,
    '--pp-link': c.link,
    '--pp-accent': c.accent,
    '--pp-check-icon': checkIcon(c.check),
    '--pp-font': prefs.fontStack,
    '--pp-size': `${size}px`,
    '--pp-lh': String(paper.lineHeight),
    '--pp-measure': LINE_LENGTHS[prefs.lineLength],
    '--pp-h1': `${paper.titleScale}em`,
    '--pp-h2': `${paper.h2Scale}em`,
    '--pp-h3': `${paper.h3Scale}em`,
    '--pp-quote': `${paper.quoteScale}em`,
    '--pp-title-weight': String(paper.titleWeight),
    '--pp-heading-weight': String(paper.headingWeight),
    '--pp-para': `${paper.paragraphSpacing}em`,
    '--pp-indent': `${paper.paragraphIndent}em`,
    '--pp-bullet': `'${paper.bullet}'`
  }
}

export function varsToStyle(vars: Record<string, string>): string {
  return Object.entries(vars)
    .map(([key, value]) => `${key}: ${value}`)
    .join('; ')
}

export const PAPER_CSS = `
.pencilt-paper {
  max-width: var(--pp-measure);
  color: var(--pp-ink);
  font-family: var(--pp-font);
  font-size: var(--pp-size);
  line-height: var(--pp-lh);
  font-kerning: normal;
  font-variant-ligatures: common-ligatures;
  overflow-wrap: break-word;
  -webkit-font-smoothing: antialiased;
}
.pencilt-paper > :first-child { margin-top: 0; }
.pencilt-paper p { margin: 0 0 var(--pp-para); }
.pencilt-paper p + p { text-indent: var(--pp-indent); }
.pencilt-paper h1, .pencilt-paper h2, .pencilt-paper h3,
.pencilt-paper h4, .pencilt-paper h5, .pencilt-paper h6 {
  color: var(--pp-ink);
  font-family: var(--pp-font);
  text-wrap: balance;
}
.pencilt-paper h1 {
  margin: 0 0 0.6em;
  font-size: var(--pp-h1);
  font-weight: var(--pp-title-weight);
  line-height: 1.08;
  letter-spacing: -0.02em;
}
.pencilt-paper h1:not(:first-child) { margin-top: 1.2em; }
.pencilt-paper h2 {
  margin: 1.6em 0 0.5em;
  font-size: var(--pp-h2);
  font-weight: var(--pp-heading-weight);
  line-height: 1.2;
  letter-spacing: -0.01em;
}
.pencilt-paper h3 {
  margin: 1.4em 0 0.4em;
  font-size: var(--pp-h3);
  font-weight: var(--pp-heading-weight);
  line-height: 1.3;
}
.pencilt-paper h4, .pencilt-paper h5, .pencilt-paper h6 {
  margin: 1.2em 0 0.3em;
  font-size: 1em;
  font-weight: var(--pp-heading-weight);
}
.pencilt-paper .paper-meta {
  margin: -0.3em 0 2em;
  color: var(--pp-mark);
  font-family: var(--font-sans, ui-sans-serif, system-ui, sans-serif);
  font-size: 13px;
  line-height: 1.5;
  letter-spacing: 0.02em;
  text-indent: 0;
}
.pencilt-paper strong, .pencilt-paper b { font-weight: 600; }
.pencilt-paper a {
  color: var(--pp-link);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.2em;
}
.pencilt-paper ul, .pencilt-paper ol {
  margin: 0 0 var(--pp-para);
  padding: 0;
  list-style: none;
}
.pencilt-paper li { position: relative; margin: 0; }
.pencilt-paper li > p { margin: 0; }
.pencilt-paper li > ul, .pencilt-paper li > ol { margin: 0; padding-left: 1.4em; }
.pencilt-paper ul > li::before {
  content: var(--pp-bullet);
  position: absolute;
  left: -1.4em;
  color: var(--pp-mark);
}
.pencilt-paper ol { counter-reset: pp-item; }
.pencilt-paper ol > li { counter-increment: pp-item; }
.pencilt-paper ol > li::before {
  content: counter(pp-item) '.';
  position: absolute;
  left: -2em;
  width: 1.6em;
  color: var(--pp-mark);
  font-variant-numeric: tabular-nums;
  text-align: right;
}
.pencilt-paper ul > li.task-list-item::before { content: none; }
.pencilt-paper .task-list-item-checkbox {
  appearance: none;
  -webkit-appearance: none;
  position: absolute;
  top: calc((var(--pp-lh) * 1em - 0.8em) / 2);
  left: -1.4em;
  width: 0.8em;
  height: 0.8em;
  margin: 0;
  border: 1.5px solid var(--pp-mark);
  border-radius: 4px;
  background: transparent;
}
.pencilt-paper .task-list-item-checkbox:checked {
  border-color: var(--pp-accent);
  background: var(--pp-accent) var(--pp-check-icon) center / 80% no-repeat;
}
.pencilt-paper .task-list-item:has(> .task-list-item-checkbox:checked) {
  color: var(--pp-mark);
  text-decoration: line-through;
  text-decoration-thickness: 1px;
}
.pencilt-paper blockquote {
  position: relative;
  margin: 0 0 var(--pp-para);
  padding: 0;
  font-size: var(--pp-quote);
  font-style: italic;
  line-height: 1.45;
}
.pencilt-paper blockquote p { margin: 0 0 0.5em; text-indent: 0; }
.pencilt-paper blockquote > :last-child { margin-bottom: 0; }
.pencilt-paper[data-quote='mark'] blockquote::before {
  content: '\\201C';
  position: absolute;
  left: -1.15em;
  color: var(--pp-mark);
}
.pencilt-paper[data-quote='rule'] blockquote {
  padding-left: 1em;
  border-left: 2px solid var(--pp-rule);
  color: var(--pp-mark);
  font-style: normal;
}
.pencilt-paper[data-quote='indent'] blockquote {
  padding-left: 2em;
  font-style: normal;
}
.pencilt-paper code {
  padding: 0.1em 0.3em;
  border-radius: 6px;
  background: var(--pp-code-bg);
  color: var(--pp-ink);
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: 0.78em;
}
.pencilt-paper pre {
  margin: 0 0 var(--pp-para);
  padding: 1em 1.2em;
  overflow-x: auto;
  border-radius: 8px;
  background: var(--pp-code-bg);
  font-size: 0.75em;
  line-height: 1.6;
  text-indent: 0;
}
.pencilt-paper pre code { padding: 0; background: none; font-size: 1em; }
.pencilt-paper .table-wrap { margin: 0 0 var(--pp-para); overflow-x: auto; }
.pencilt-paper table {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--font-sans, ui-sans-serif, system-ui, sans-serif);
  font-size: 14px;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
}
.pencilt-paper th {
  padding: 0 12px 10px 0;
  border-bottom: 1px solid var(--pp-rule);
  color: var(--pp-mark);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.02em;
  text-align: left;
}
.pencilt-paper td {
  height: 48px;
  padding: 0 12px 0 0;
  border-bottom: 1px solid var(--pp-rule);
}
.pencilt-paper tr:last-child td { border-bottom: none; }
.pencilt-paper hr {
  height: 1px;
  margin: 2em 0;
  border: none;
  background: var(--pp-rule);
}
.pencilt-paper img { max-width: 100%; height: auto; border-radius: 8px; }
.pencilt-paper .footnotes {
  margin-top: 2.5em;
  padding-top: 1em;
  border-top: 1px solid var(--pp-rule);
  color: var(--pp-mark);
  font-size: 0.8em;
}
.pencilt-paper .footnotes-sep { display: none; }
.pencilt-paper .table-of-contents {
  margin: 0 0 var(--pp-para);
  font-family: var(--font-sans, ui-sans-serif, system-ui, sans-serif);
  font-size: 14px;
}
.pencilt-paper .table-of-contents ul > li::before { content: none; }
.pencilt-paper .table-of-contents ul ul { padding-left: 1em; }
.pencilt-paper .hljs-keyword, .pencilt-paper .hljs-built_in, .pencilt-paper .hljs-tag,
.pencilt-paper .hljs-selector-tag, .pencilt-paper .hljs-name { color: var(--pp-link); }
.pencilt-paper .hljs-string, .pencilt-paper .hljs-attr, .pencilt-paper .hljs-attribute,
.pencilt-paper .hljs-addition { color: color-mix(in oklab, var(--pp-ink) 55%, oklch(0.6 0.13 150)); }
.pencilt-paper .hljs-number, .pencilt-paper .hljs-literal, .pencilt-paper .hljs-symbol,
.pencilt-paper .hljs-deletion { color: color-mix(in oklab, var(--pp-ink) 50%, oklch(0.62 0.15 40)); }
.pencilt-paper .hljs-comment, .pencilt-paper .hljs-quote, .pencilt-paper .hljs-meta { color: var(--pp-mark); font-style: italic; }
.pencilt-paper .hljs-title, .pencilt-paper .hljs-section { font-weight: 600; }
`

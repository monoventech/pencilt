import { oklchToHex } from './color'
import type { Paper } from './papers'

export interface PaperPdfConfig {
  font: Paper['pdfFont']
  monoFont: 'Courier'
  fontSize: number
  lineHeight: number
  titleSize: number
  h2Size: number
  h3Size: number
  quoteSize: number
  paragraphSpacing: number
  paragraphIndent: number
  bullet: string
  colors: {
    canvas: string
    ink: string
    mark: string
    rule: string
    codeBg: string
    link: string
  }
}

export function paperPdfConfig(paper: Paper): PaperPdfConfig {
  const c = paper.light
  const fontSize = paper.pdfFont === 'Courier' ? 11 : paper.pdfFont === 'Helvetica' ? 10 : 11.5
  return {
    font: paper.pdfFont,
    monoFont: 'Courier',
    fontSize,
    lineHeight: Math.min(paper.lineHeight, 1.9) * 0.92,
    titleSize: Math.round(fontSize * paper.titleScale * 0.85),
    h2Size: Math.round(fontSize * paper.h2Scale),
    h3Size: Math.round(fontSize * paper.h3Scale),
    quoteSize: Math.round(fontSize * paper.quoteScale),
    paragraphSpacing: Math.round(fontSize * paper.paragraphSpacing * 0.8),
    paragraphIndent: Math.round(fontSize * paper.paragraphIndent),
    bullet: paper.bullet === '•' ? '•' : '-',
    colors: {
      canvas: oklchToHex(c.canvas),
      ink: oklchToHex(c.ink),
      mark: oklchToHex(c.mark),
      rule: oklchToHex(c.rule),
      codeBg: oklchToHex(c.codeBg),
      link: oklchToHex(c.link)
    }
  }
}

const OKLCH = /oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+))?\s*\)/i

function toByte(linear: number): number {
  const clamped = Math.min(1, Math.max(0, linear))
  const srgb = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055
  return Math.round(Math.min(1, Math.max(0, srgb)) * 255)
}

export function oklchToHex(value: string): string {
  const match = OKLCH.exec(value)
  if (!match) return value
  const l = Number(match[1])
  const c = Number(match[2])
  const h = (Number(match[3]) * Math.PI) / 180
  const a = c * Math.cos(h)
  const b = c * Math.sin(h)

  const l_ = l + 0.3963377774 * a + 0.2158037573 * b
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b
  const s_ = l - 0.0894841775 * a - 1.291485548 * b
  const lc = l_ ** 3
  const mc = m_ ** 3
  const sc = s_ ** 3

  const r = 4.0767416621 * lc - 3.3077115913 * mc + 0.2309699292 * sc
  const g = -1.2684380046 * lc + 2.6097574011 * mc - 0.3413193965 * sc
  const bl = -0.0041960863 * lc - 0.7034186147 * mc + 1.707614701 * sc

  return `#${[r, g, bl].map((v) => toByte(v).toString(16).padStart(2, '0')).join('')}`
}

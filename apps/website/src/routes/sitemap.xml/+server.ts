export const prerender = true

const PAGES = ['/', '/download/', '/changelog/', '/legal/privacy/', '/legal/terms/']

export function GET(): Response {
  const urls = PAGES.map((path) => `  <url><loc>https://pencilt.com${path}</loc></url>`).join('\n')
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
  return new Response(body, { headers: { 'Content-Type': 'application/xml' } })
}

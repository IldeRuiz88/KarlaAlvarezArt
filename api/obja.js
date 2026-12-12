// Función de Vercel: devuelve una página mínima con las etiquetas Open Graph de una obra.
// Solo la reciben los rastreadores de redes sociales (WhatsApp, Facebook, X, Pinterest...),
// que no ejecutan JavaScript; las personas siguen recibiendo la web normal (ver vercel.json).

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function supabaseUrl() {
  let u = String(process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim().replace(/^["']|["']$/g, '')
  if (!u) return ''
  if (!u.includes('.')) u += '.supabase.co'
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u
  return u.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '')
}

export default async function handler(req, res) {
  const id = String(req.query.id || '')
  const host = req.headers['x-forwarded-host'] || req.headers.host
  const origin = `https://${host}`
  const pageUrl = `${origin}/obra/${id}`

  let work = null
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  const base = supabaseUrl()
  const key = String(process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '').trim()

  if (isUuid && base && key) {
    try {
      const r = await fetch(
        `${base}/rest/v1/works?id=eq.${id}&select=title,year,technique,dimensions,description,image_url&limit=1`,
        { headers: { apikey: key, Authorization: `Bearer ${key}` } }
      )
      if (r.ok) work = (await r.json())[0] || null
    } catch {
      /* se devuelve la versión genérica */
    }
  }

  const title = work ? `${work.title} — Karla Alvarez` : 'Karla Alvarez — Artista plástica'
  const details = work ? [work.technique, work.dimensions, work.year].filter(Boolean).join(' · ') : ''
  const description = work?.description?.trim() || details || 'Portafolio de Karla Alvarez, artista plástica.'
  // Miniatura ligera (api/og.js). El parámetro v cambia si se sustituye la foto, para refrescar cachés.
  const hash = (str) => { let h = 0; for (const c of str) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h).toString(36) }
  const image = work?.image_url ? `${origin}/api/og?id=${id}&v=${hash(work.image_url)}` : ''

  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Karla Alvarez">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(pageUrl)}">
${image ? `<meta property="og:image" content="${esc(image)}">
<meta property="og:image:type" content="image/jpeg">` : ''}
<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
${image ? `<meta name="twitter:image" content="${esc(image)}">` : ''}
<link rel="canonical" href="${esc(pageUrl)}">
</head>
<body>
<h1>${esc(title)}</h1>
${image ? `<img src="${esc(image)}" alt="${esc(work?.title || '')}" width="600">` : ''}
<p>${esc(description)}</p>
<p><a href="${esc(pageUrl)}">Ver la obra</a></p>
</body>
</html>`

  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400')
  res.status(200).send(html)
}

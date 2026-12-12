// Función de Vercel: devuelve una miniatura ligera (JPEG, máx. 1200 px, < ~250 KB) de una obra.
// WhatsApp, Instagram y otras redes no muestran la miniatura si la imagen es pesada, y las fotos
// originales de la galería pueden pesar más de 1 MB. Por eso api/obra.js apunta aquí en og:image.
//
// Seguridad: solo recibe el id de la obra; la imagen se toma de la base de datos, nunca de un
// parámetro de la URL, para que no se pueda usar como proxy de imágenes ajenas.

import sharp from 'sharp'

const MAX_BYTES = 250 * 1024
const MAX_SIDE = 1200

function supabaseUrl() {
  let u = String(process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim().replace(/^["']|["']$/g, '')
  if (!u) return ''
  if (!u.includes('.')) u += '.supabase.co'
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u
  return u.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '')
}

const fail = (res, code, msg) => {
  res.setHeader('Cache-Control', 'public, s-maxage=60')
  res.status(code).send(msg)
}

export default async function handler(req, res) {
  const id = String(req.query.id || '')
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return fail(res, 400, 'id inválido')

  const base = supabaseUrl()
  const key = String(process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '').trim()
  if (!base || !key) return fail(res, 500, 'Supabase no configurado')

  try {
    const r = await fetch(`${base}/rest/v1/works?id=eq.${id}&select=image_url&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    })
    if (!r.ok) return fail(res, 502, 'No se pudo consultar la obra')
    const imageUrl = (await r.json())[0]?.image_url
    if (!imageUrl) return fail(res, 404, 'Obra no encontrada')
    // Solo se descargan imágenes del propio almacenamiento de Supabase.
    if (!imageUrl.startsWith(base + '/')) return fail(res, 400, 'Origen de imagen no permitido')

    const img = await fetch(imageUrl)
    if (!img.ok) return fail(res, 502, 'No se pudo descargar la imagen')
    const input = Buffer.from(await img.arrayBuffer())

    // Se baja la calidad hasta que la miniatura quede por debajo del límite.
    let out
    for (const quality of [82, 72, 62, 52, 42]) {
      out = await sharp(input)
        .rotate() // respeta la orientación de las fotos del móvil
        .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
        .flatten({ background: '#ffffff' })
        .jpeg({ quality, mozjpeg: true })
        .toBuffer()
      if (out.length <= MAX_BYTES) break
    }

    res.setHeader('Content-Type', 'image/jpeg')
    res.setHeader('Content-Length', out.length)
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800')
    res.status(200).send(out)
  } catch (e) {
    fail(res, 500, 'Error generando la miniatura')
  }
}

// Genera, en el navegador, una imagen vertical 1080×1920 (formato Story de Instagram/WhatsApp)
// con la pintura, su título y sus datos. No se sube a ningún sitio: se crea al momento.

const W = 1080
const H = 1920

export const THEMES = {
  claro: { label: 'Claro', bg: '#F5F2EB', ink: '#121212', muted: '#6B6B67', frame: '#FFFFFF', shadow: 'rgba(18,18,18,0.22)' },
  oscuro: { label: 'Oscuro', bg: '#121212', ink: '#F5F2EB', muted: '#A8A59C', frame: '#1C1C1C', shadow: 'rgba(0,0,0,0.55)' },
}
const ACCENT = '#B85D36'
const SERIF = '"Playfair Display", Georgia, serif'
const SANS = 'Inter, system-ui, sans-serif'

async function loadImage(src) {
  let url = src
  try {
    const r = await fetch(src, { mode: 'cors' })
    if (!r.ok) throw new Error('descarga')
    url = URL.createObjectURL(await r.blob())
  } catch {
    /* se intenta la carga directa con CORS */
  }
  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.src = url
  await img.decode()
  return img
}

// Texto centrado con espaciado entre letras (compatible con todos los navegadores).
function spaced(ctx, text, cx, y, { font, color, spacing }) {
  ctx.font = font
  ctx.fillStyle = color
  ctx.textAlign = 'left'
  const chars = [...text]
  const widths = chars.map((c) => ctx.measureText(c).width)
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1)
  let x = cx - total / 2
  chars.forEach((c, i) => {
    ctx.fillText(c, x, y)
    x += widths[i] + spacing
  })
  ctx.textAlign = 'center'
}

// Divide un texto en líneas que quepan en maxWidth (máx. maxLines, con «…» si no cabe).
function wrap(ctx, text, maxWidth, maxLines) {
  const words = String(text).split(/\s+/).filter(Boolean)
  const lines = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width <= maxWidth || !line) line = test
    else {
      lines.push(line)
      line = w
    }
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    let last = kept[maxLines - 1]
    while (last.length > 1 && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1)
    kept[maxLines - 1] = last + '…'
    return kept
  }
  return lines
}

export async function renderStory({ src, title, year, technique, dimensions, theme = 'claro', domain = '' }) {
  const t = THEMES[theme] || THEMES.claro

  try {
    await Promise.all([
      document.fonts.load(`400 70px ${SERIF}`),
      document.fonts.load(`500 28px ${SANS}`),
      document.fonts.load(`400 30px ${SANS}`),
    ])
  } catch {
    /* se usan las fuentes de respaldo */
  }

  const img = await loadImage(src)
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'

  ctx.fillStyle = t.bg
  ctx.fillRect(0, 0, W, H)

  // Instagram tapa ~250 px arriba y abajo con su interfaz: el contenido importante queda entre medias.
  spaced(ctx, 'KARLA ALVAREZ', W / 2, 300, { font: `500 28px ${SANS}`, color: t.ink, spacing: 9 })

  // Pintura, centrada en su recuadro y sin recortar
  const box = { y: 360, h: 960 }
  const pad = 26
  const maxW = W - 180 - pad * 2
  const maxH = box.h - pad * 2
  const scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight)
  const dw = img.naturalWidth * scale
  const dh = img.naturalHeight * scale
  const fw = dw + pad * 2
  const fh = dh + pad * 2
  const fx = (W - fw) / 2
  const fy = box.y + (box.h - fh) / 2

  ctx.save()
  ctx.shadowColor = t.shadow
  ctx.shadowBlur = 60
  ctx.shadowOffsetY = 24
  ctx.fillStyle = t.frame
  ctx.fillRect(fx, fy, fw, fh)
  ctx.restore()
  ctx.drawImage(img, fx + pad, fy + pad, dw, dh)

  // Título
  ctx.font = `400 66px ${SERIF}`
  ctx.fillStyle = t.ink
  const lines = wrap(ctx, title || '', W - 180, 2)
  let y = 1420
  lines.forEach((l, i) => {
    ctx.fillText(l, W / 2, y + i * 78)
  })
  y += (lines.length - 1) * 78

  // Línea de acento
  ctx.fillStyle = ACCENT
  ctx.fillRect(W / 2 - 40, y + 40, 80, 3)

  // Técnica · medidas · año (se reduce la letra si no cabe)
  const details = [technique, dimensions, year].filter(Boolean).join('  ·  ')
  if (details) {
    let size = 30
    ctx.font = `400 ${size}px ${SANS}`
    while (ctx.measureText(details).width > W - 160 && size > 20) {
      size -= 1
      ctx.font = `400 ${size}px ${SANS}`
    }
    ctx.fillStyle = t.muted
    ctx.fillText(details, W / 2, y + 100)
  }

  if (domain) spaced(ctx, domain.toUpperCase(), W / 2, y + 160, { font: `400 22px ${SANS}`, color: t.muted, spacing: 4 })

  const blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo crear la imagen'))), 'image/jpeg', 0.92)
  )
  const safe = String(title || 'obra')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .toLowerCase()
  return new File([blob], `story-${safe || 'obra'}.jpg`, { type: 'image/jpeg' })
}

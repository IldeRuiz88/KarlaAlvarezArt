import { useState } from 'react'
import StoryShare from './StoryShare'

// Botones para compartir una obra. En móvil, "Compartir" abre el menú nativo del teléfono
// (desde ahí se puede enviar a Instagram, WhatsApp, Mensajes, etc.).
export default function ShareButtons({ title, image, text, story }) {
  const [copied, setCopied] = useState(false)
  const [storyOpen, setStoryOpen] = useState(false)

  const url = typeof window !== 'undefined' ? window.location.href : ''
  const message = text || `${title} — Karla Alvarez`
  const u = encodeURIComponent(url)
  const m = encodeURIComponent(message)

  const links = [
    { label: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(`${message} ${url}`)}` },
    { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { label: 'X', href: `https://twitter.com/intent/tweet?text=${m}&url=${u}` },
    {
      label: 'Pinterest',
      href: `https://pinterest.com/pin/create/button/?url=${u}&media=${encodeURIComponent(image || '')}&description=${m}`,
    },
  ]

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  const nativeShare = async () => {
    try {
      await navigator.share({ title: message, text: message, url })
    } catch {
      /* el usuario canceló */
    }
  }

  // Respaldo para conexiones no seguras (http), permisos denegados o navegadores antiguos.
  const legacyCopy = () => {
    const t = document.createElement('textarea')
    t.value = url
    t.setAttribute('readonly', '')
    t.style.position = 'fixed'
    t.style.opacity = '0'
    document.body.appendChild(t)
    t.select()
    t.setSelectionRange(0, url.length)
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {
      ok = false
    }
    t.remove()
    return ok
  }

  const copy = async () => {
    let ok = false
    try {
      await navigator.clipboard.writeText(url)
      ok = true
    } catch {
      ok = legacyCopy()
    }
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } else {
      window.prompt('Copia este enlace:', url)
    }
  }

  const item = 'text-[11px] uppercase tracking-[0.2em] text-muted transition hover:text-terracota'

  return (
    <div className="mt-14 border-t border-line pt-8">
      <p className="label mb-4">Compartir esta obra</p>
      <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-3">
        {canNativeShare && (
          <button onClick={nativeShare} className="link-line">
            Compartir…
          </button>
        )}
        {story && (
          <button onClick={() => setStoryOpen(true)} className="link-line">
            Crear Story
          </button>
        )}
        {links.map((l) => (
          <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className={item}>
            {l.label}
          </a>
        ))}
        <button onClick={copy} className={item} aria-live="polite">
          {copied ? '¡Enlace copiado!' : 'Copiar enlace'}
        </button>
      </div>
      {storyOpen && story && <StoryShare work={story} onClose={() => setStoryOpen(false)} />}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { THEMES, renderStory } from '../lib/storyImage'

// Ventana para crear la imagen de Story de una obra: vista previa, estilo claro/oscuro,
// «Compartir» (menú del teléfono → Instagram Historia, WhatsApp Estado…) y «Descargar».
export default function StoryShare({ work, onClose }) {
  const [theme, setTheme] = useState('claro')
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  useEffect(() => {
    let cancelled = false
    let url = ''
    setStatus('loading')
    renderStory({ ...work, theme, domain: window.location.host })
      .then((f) => {
        if (cancelled) return
        url = URL.createObjectURL(f)
        setFile(f)
        setPreview(url)
        setStatus('ready')
      })
      .catch(() => !cancelled && setStatus('error'))
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [work.src, work.title, work.year, work.technique, work.dimensions, theme])

  const canShareFile =
    status === 'ready' &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })

  const download = () => {
    const a = document.createElement('a')
    a.href = preview
    a.download = file.name
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  // Debe llamarse directamente desde el toque del botón (el archivo ya está generado).
  const share = async () => {
    try {
      await navigator.share({
        files: [file],
        title: work.title,
        text: `${work.title} — Karla Alvarez\n${window.location.href}`,
      })
    } catch (e) {
      if (e?.name !== 'AbortError') download()
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Crear imagen para Story"
      onClick={onClose}
    >
      <div
        className="max-h-[94vh] w-full max-w-sm overflow-y-auto bg-paper p-5 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <p className="label !text-ink">Imagen para Story</p>
          <button onClick={onClose} className="label p-1 hover:text-terracota" aria-label="Cerrar">
            Cerrar ✕
          </button>
        </div>

        <div className="mx-auto flex aspect-[9/16] max-h-[50vh] items-center justify-center bg-hueso">
          {status === 'ready' && <img src={preview} alt="Vista previa de la Story" className="h-full w-full object-contain" />}
          {status === 'loading' && <span className="label">Creando imagen…</span>}
          {status === 'error' && (
            <span className="px-6 text-sm text-red-700">No se pudo crear la imagen. Prueba de nuevo o con otra obra.</span>
          )}
        </div>

        <div className="mt-4 flex justify-center gap-6">
          {Object.entries(THEMES).map(([key, t]) => (
            <button
              key={key}
              onClick={() => setTheme(key)}
              className={`border-b pb-1 text-[10px] uppercase tracking-[0.22em] transition ${
                theme === key ? 'border-terracota text-ink' : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-5 flex flex-col gap-3">
          {canShareFile && (
            <button onClick={share} className="btn-primary w-full">
              Compartir en Story
            </button>
          )}
          <button onClick={download} disabled={status !== 'ready'} className={`${canShareFile ? 'btn-outline' : 'btn-primary'} w-full disabled:opacity-40`}>
            Descargar imagen
          </button>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-muted">
          {canShareFile
            ? 'Al pulsar «Compartir en Story» elige Instagram y luego «Historia», o WhatsApp y «Mi estado». El enlace a la obra puedes añadirlo con el adhesivo de enlace de Instagram.'
            : 'Descarga la imagen y súbela desde Instagram (Historia) o WhatsApp (Estado). En un móvil, este botón abre directamente el menú para compartir.'}
        </p>
      </div>
    </div>,
    document.body
  )
}

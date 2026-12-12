import { useEffect, useRef, useState } from 'react'

const ZOOM = 2.5 // aumentos de la lupa
const HOLD_MS = 220 // en móvil: tiempo que hay que mantener pulsado para activar la lupa
const MOVE_TOLERANCE = 8 // en móvil: si el dedo se mueve más de esto antes, es un desplazamiento normal

// Imagen con lupa circular.
//  - Ordenador: la lupa sigue al cursor al pasar por encima de la obra.
//  - Móvil: mantener pulsado y arrastrar. Un deslizamiento rápido sigue desplazando la página
//    con normalidad, y al soltar la lupa desaparece.
export default function Magnifier({ src, alt }) {
  const wrapRef = useRef(null)
  const imgRef = useRef(null)
  const [lens, setLens] = useState(null) // { x, y, w, h, touch }
  const [canHover, setCanHover] = useState(true)

  useEffect(() => {
    try {
      setCanHover(window.matchMedia('(hover: hover) and (pointer: fine)').matches)
    } catch {
      setCanHover(true)
    }
  }, [])

  // Posición del puntero dentro de la imagen (en píxeles) y tamaño visible de la imagen.
  const place = (clientX, clientY, touch) => {
    const img = imgRef.current
    if (!img) return
    const r = img.getBoundingClientRect()
    if (!r.width || !r.height) return
    setLens({
      x: Math.min(r.width, Math.max(0, clientX - r.left)),
      y: Math.min(r.height, Math.max(0, clientY - r.top)),
      w: r.width,
      h: r.height,
      touch,
    })
  }

  // Táctil: eventos nativos para poder cancelar el desplazamiento solo mientras la lupa está activa.
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    let timer = null
    let active = false
    let sx = 0
    let sy = 0

    const start = (e) => {
      const t = e.touches[0]
      sx = t.clientX
      sy = t.clientY
      clearTimeout(timer)
      timer = setTimeout(() => {
        active = true
        place(sx, sy, true)
        if (navigator.vibrate) navigator.vibrate(8)
      }, HOLD_MS)
    }
    const move = (e) => {
      const t = e.touches[0]
      if (active) {
        e.preventDefault() // mientras la lupa está activa, la página no se desplaza
        place(t.clientX, t.clientY, true)
      } else if (Math.hypot(t.clientX - sx, t.clientY - sy) > MOVE_TOLERANCE) {
        clearTimeout(timer) // era un desplazamiento normal
      }
    }
    const end = () => {
      clearTimeout(timer)
      active = false
      setLens(null)
    }
    const noMenu = (e) => e.preventDefault() // evita el menú de "guardar imagen" al mantener pulsado

    el.addEventListener('touchstart', start, { passive: true })
    el.addEventListener('touchmove', move, { passive: false })
    el.addEventListener('touchend', end)
    el.addEventListener('touchcancel', end)
    el.addEventListener('contextmenu', noMenu)
    return () => {
      clearTimeout(timer)
      el.removeEventListener('touchstart', start)
      el.removeEventListener('touchmove', move)
      el.removeEventListener('touchend', end)
      el.removeEventListener('touchcancel', end)
      el.removeEventListener('contextmenu', noMenu)
    }
  }, [])

  const size = lens?.touch ? 150 : 200
  let left = 0
  let top = 0
  if (lens) {
    if (lens.touch) {
      // En móvil la lupa va encima del dedo, para que no la tape.
      left = Math.min(Math.max(lens.x - size / 2, 0), Math.max(lens.w - size, 0))
      top = lens.y - size - 36
    } else {
      left = lens.x - size / 2
      top = lens.y - size / 2
    }
  }

  return (
    <div className="mx-auto mt-14 w-fit max-w-full">
      <div className="bg-white p-3 shadow-[0_10px_40px_-15px_rgba(18,18,18,0.25)] md:p-4">
      <div
        ref={wrapRef}
        className="relative inline-block max-w-full select-none"
        style={{
          cursor: lens && !lens.touch ? 'none' : 'crosshair',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        }}
        onMouseMove={canHover ? (e) => place(e.clientX, e.clientY, false) : undefined}
        onMouseLeave={canHover ? () => setLens(null) : undefined}
      >
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          draggable={false}
          className="block max-h-[75vh] w-auto max-w-full"
        />
        {lens && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-20 rounded-full border-[3px] border-white shadow-[0_10px_35px_rgba(18,18,18,0.35)]"
            style={{
              width: size,
              height: size,
              left,
              top,
              backgroundImage: `url("${src}")`,
              backgroundRepeat: 'no-repeat',
              backgroundSize: `${lens.w * ZOOM}px ${lens.h * ZOOM}px`,
              backgroundPosition: `${size / 2 - lens.x * ZOOM}px ${size / 2 - lens.y * ZOOM}px`,
            }}
          />
        )}
      </div>
      </div>
      <p className="label mt-4">
        {canHover
          ? 'Pasa el cursor sobre la obra para ver el detalle'
          : 'Mantén pulsada la obra y arrastra para ver el detalle'}
      </p>
    </div>
  )
}

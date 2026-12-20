import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

// Panel que sube desde abajo (cómodo con una mano). Se cierra tocando fuera,
// con la X o arrastrando hacia abajo desde el asa. Si sale el teclado, se apoya justo encima
// (usa el hueco visible que publica lib/teclado.js) para que nunca tape lo que escribes. Se pinta en <body> para quedar encima de todo.
export default function Hoja({ titulo, onCerrar, children }) {
  const [arrastre, setArrastre] = useState(0)
  const inicio = useRef(null)

  const empezar = (e) => { inicio.current = e.touches[0].clientY }
  const mover = (e) => { if (inicio.current !== null) setArrastre(Math.max(0, e.touches[0].clientY - inicio.current)) }
  const soltar = () => { if (arrastre > 110) onCerrar(); setArrastre(0); inicio.current = null }

  return createPortal(
    <div className="fundido fixed inset-x-0 top-[var(--vv-top,0px)] z-50 flex h-[var(--vv-alto,100dvh)] items-end justify-center bg-black/70 backdrop-blur-[6px]" onClick={onCerrar}>
      <div
        className="hoja-entrada hoja-panel relative flex max-h-[calc(var(--vv-alto,100dvh)*0.9)] w-full max-w-md flex-col rounded-t-[28px] border border-b-0 border-borde bg-[#121214] shadow-[0_-20px_60px_-20px_rgba(0,0,0,.9),inset_0_1px_0_rgba(255,255,255,.06)]"
        style={arrastre ? { transform: `translateY(${arrastre}px)`, transition: 'none' } : undefined}
        onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="px-5 pb-2 pt-2.5" onTouchStart={empezar} onTouchMove={mover} onTouchEnd={soltar}>
          <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-linea" aria-hidden="true" />
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-titulo text-[19px] font-semibold">{titulo}</h2>
            <button onClick={onCerrar} aria-label="Cerrar" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/[.05] text-suave hover:text-texto"><X size={18} /></button>
          </div>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2">{children}</div>
      </div>
    </div>
  , document.body)
}

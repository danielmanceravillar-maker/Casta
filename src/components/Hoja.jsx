import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

// Panel que sube desde abajo (cómodo en el móvil).
// Se pinta directamente en <body> para quedar siempre por encima de todo.
export default function Hoja({ titulo, onCerrar, children }) {
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm" onClick={onCerrar}>
      <div className="hoja-entrada flex max-h-[88vh] w-full max-w-md flex-col rounded-t-3xl border border-borde bg-tarjeta"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <h2 className="font-titulo text-lg font-semibold">{titulo}</h2>
          <button onClick={onCerrar} aria-label="Cerrar" className="grid h-9 w-9 place-items-center rounded-full bg-fondo text-suave"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>
  , document.body)
}

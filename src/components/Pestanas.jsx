import { useLayoutEffect, useRef, useState } from 'react'

// Control segmentado con indicador que se desliza a la opción activa.
// opciones: [{ valor, texto, Icono? }] · color: 'oro' | 'ligas'
export default function Pestanas({ opciones, valor, onCambio, color = 'oro', desplazable = false, className = '' }) {
  const caja = useRef(null)
  const [ind, setInd] = useState(null)

  useLayoutEffect(() => {
    const el = caja.current?.querySelector(`[data-valor="${CSS.escape(String(valor))}"]`)
    if (!el) return
    setInd({ left: el.offsetLeft, width: el.offsetWidth })
    if (desplazable) el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [valor, opciones.length, desplazable])

  const fondo = color === 'ligas' ? 'bg-ligas shadow-[0_8px_20px_-10px_rgba(91,140,255,.8)]' : 'bg-oro'
  const activoTexto = color === 'ligas' ? 'text-white' : 'text-fondo'
  return (
    <div ref={caja} role="tablist"
      className={`relative flex rounded-2xl border border-borde bg-capa p-1 shadow-[inset_0_1px_2px_rgba(0,0,0,.5)] ${desplazable ? 'sin-barra overflow-x-auto' : ''} ${className}`}>
      {ind && <span aria-hidden="true" className={`absolute top-1 bottom-1 rounded-xl ${fondo} transition-all duration-500 [transition-timing-function:cubic-bezier(.3,1.35,.4,1)]`} style={{ left: ind.left, width: ind.width }} />}
      {opciones.map(({ valor: v, texto, Icono }) => (
        <button key={v} data-valor={v} role="tab" aria-selected={v === valor} onClick={() => onCambio(v)}
          className={`relative z-[1] flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-[13px] font-semibold ${desplazable ? 'shrink-0' : 'flex-1'} ${v === valor ? activoTexto : 'text-suave hover:text-texto'}`}>
          {Icono && <Icono size={15} strokeWidth={2} />}{texto}
        </button>
      ))}
    </div>
  )
}

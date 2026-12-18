import { useRef } from 'react'
import { Minus, Plus } from 'lucide-react'
import { vibrar } from '../lib/ui/contar.jsx'

// Número con botones − y + grandes (cómodos con las manos cansadas).
// Mantener pulsado repite. Tocar el número permite escribirlo.
export default function Stepper({ valor, onCambio, paso = 1, min = 0, max = 999, unidad, decimales = false, grande = false }) {
  const valorRef = useRef(valor)
  valorRef.current = valor
  const temporizador = useRef(null)

  const ajustar = (d) => {
    const n = Math.min(max, Math.max(min, Math.round((Number(valorRef.current || 0) + d) * 100) / 100))
    valorRef.current = n
    onCambio(n)
    vibrar(6)
  }
  const pulsar = (d) => {
    ajustar(d)
    let espera = 380
    const repetir = () => { ajustar(d); espera = Math.max(70, espera * 0.8); temporizador.current = setTimeout(repetir, espera) }
    temporizador.current = setTimeout(repetir, espera)
  }
  const soltar = () => clearTimeout(temporizador.current)
  const alto = grande ? 'h-14' : 'h-12'

  const Btn = ({ d, Icono, etiqueta }) => (
    <button type="button" aria-label={etiqueta}
      onPointerDown={(e) => { e.preventDefault(); pulsar(d) }} onPointerUp={soltar} onPointerLeave={soltar} onPointerCancel={soltar}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && ajustar(d)}
      className={`grid ${alto} w-11 shrink-0 place-items-center rounded-[10px] text-suave hover:text-texto active:bg-white/[.06] active:text-oro`}>
      <Icono size={grande ? 20 : 18} strokeWidth={2.25} />
    </button>
  )

  return (
    <div className="flex items-center rounded-xl border border-borde bg-capa p-0.5 shadow-[inset_0_1px_2px_rgba(0,0,0,.45)] focus-within:border-oro/60">
      <Btn d={-paso} Icono={Minus} etiqueta="Menos" />
      <label className="flex min-w-0 flex-1 items-baseline justify-center gap-1">
        <input data-cifra type="number" inputMode={decimales ? 'decimal' : 'numeric'} value={valor}
          onFocus={(e) => e.target.select()}
          onChange={(e) => onCambio(e.target.value === '' ? '' : Number(e.target.value))}
          className={`w-full min-w-0 bg-transparent text-center font-titulo font-bold tracking-[-0.03em] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none ${grande ? 'text-[26px]' : 'text-xl'}`} />
        {unidad && <span className="text-xs text-suave">{unidad}</span>}
      </label>
      <Btn d={paso} Icono={Plus} etiqueta="Más" />
    </div>
  )
}

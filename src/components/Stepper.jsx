import { Minus, Plus } from 'lucide-react'

// Número con botones − y +. Tocar el número permite escribirlo.
export default function Stepper({ valor, onCambio, paso = 1, min = 0, max = 999, unidad, decimales = false }) {
  const ajustar = (d) => onCambio(Math.min(max, Math.max(min, Math.round((Number(valor || 0) + d) * 100) / 100)))
  return (
    <div className="flex items-center rounded-xl border border-borde bg-fondo">
      <button type="button" aria-label="Menos" onClick={() => ajustar(-paso)} className="grid h-12 w-9 shrink-0 place-items-center text-suave active:text-oro">
        <Minus size={18} />
      </button>
      <label className="flex min-w-0 flex-1 items-baseline justify-center gap-1">
        <input type="number" inputMode={decimales ? 'decimal' : 'numeric'} value={valor}
          onFocus={(e) => e.target.select()}
          onChange={(e) => onCambio(e.target.value === '' ? '' : Number(e.target.value))}
          className="w-full min-w-0 bg-transparent text-center font-titulo text-xl font-semibold outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
        {unidad && <span className="text-xs text-suave">{unidad}</span>}
      </label>
      <button type="button" aria-label="Más" onClick={() => ajustar(paso)} className="grid h-12 w-9 shrink-0 place-items-center text-suave active:text-oro">
        <Plus size={18} />
      </button>
    </div>
  )
}

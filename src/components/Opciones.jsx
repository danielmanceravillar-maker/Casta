import { Check } from 'lucide-react'

// Botones para elegir una opción (en vez de un desplegable)
export default function Opciones({ etiqueta, opciones, valor, onCambio, columnas = 2 }) {
  return (
    <div>
      {etiqueta && <span className="mb-2 block text-[12px] font-medium text-suave">{etiqueta}</span>}
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))` }}>
        {opciones.map((o) => {
          const activa = o.valor === valor
          return (
            <button key={String(o.valor)} type="button" onClick={() => onCambio(o.valor)} aria-pressed={activa}
              className={`relative rounded-xl border px-3 py-3 text-left text-sm ${
                activa ? 'border-oro/70 bg-oro/[.08] text-texto shadow-[0_0_0_3px_rgba(var(--oro-rgb),.10)]' : 'border-borde bg-capa text-suave hover:border-linea'}`}>
              {activa && <span className="absolute right-2 top-2 grid h-4 w-4 place-items-center rounded-full bg-oro text-fondo"><Check size={11} strokeWidth={3} /></span>}
              <span className={`block pr-4 font-semibold ${activa ? 'text-texto' : 'text-texto/85'}`}>{o.texto}</span>
              {o.detalle && <span className="mt-0.5 block text-[12px] leading-snug text-suave">{o.detalle}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}

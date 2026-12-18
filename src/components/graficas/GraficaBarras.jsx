import { useState } from 'react'

// Barras de una sola serie. La última (periodo actual) en dorado; toca una barra para ver su valor.
export default function GraficaBarras({ datos, unidad = '', alto = 140, inicial, etiqueta = (d) => d.etiqueta, formatoValor = (v) => v.toLocaleString('es-ES') }) {
  const [activo, setActivo] = useState(null)
  const max = Math.max(1, ...datos.map((d) => d.valor))
  const fijo = inicial ?? datos.length - 1
  const sel = activo ?? fijo
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between text-xs text-suave">
        <span>{etiqueta(datos[sel])}</span>
        <span><b className="font-titulo text-base text-texto">{formatoValor(datos[sel].valor)}</b> {unidad}</span>
      </div>
      <div className="flex items-end gap-[2px]" style={{ height: alto }} role="img" aria-label="Gráfica de barras">
        {datos.map((d, i) => (
          <button key={i} type="button" onClick={() => setActivo(i)} onMouseEnter={() => setActivo(i)} onMouseLeave={() => setActivo(null)}
            className="flex h-full flex-1 items-end" aria-label={`${etiqueta(d)}: ${formatoValor(d.valor)} ${unidad}`}>
            <span className={`barra-crece w-full rounded-t-[4px] transition-all duration-500 ${i === sel ? 'bg-oro' : i === fijo ? 'bg-oro/80' : 'bg-oro/35'}`}
              style={{ height: `${d.valor > 0 ? Math.max(3, (d.valor / max) * 100) : 0}%`, animationDelay: `${i * 28}ms` }} />
          </button>
        ))}
      </div>
      <div className="mt-1 h-px bg-borde" />
    </div>
  )
}

// Bloque con título para las pestañas de Mi progreso
export default function Seccion({ titulo, extra, children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-borde bg-tarjeta p-5 ${className}`}>
      {titulo && (
        <div className="mb-4 flex items-baseline justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-suave">{titulo}</h2>
          {extra}
        </div>
      )}
      {children}
    </section>
  )
}

// Flecha de variación respecto al periodo anterior (subir en verde, bajar en gris: sin dramas)
export function Variacion({ valor }) {
  if (valor === null || valor === undefined) return null
  if (valor === 0) return <span className="text-[11px] text-suave">=</span>
  return <span className={`text-[11px] font-semibold ${valor > 0 ? 'text-progreso' : 'text-suave'}`}>{valor > 0 ? '▲' : '▼'} {Math.abs(valor)} %</span>
}

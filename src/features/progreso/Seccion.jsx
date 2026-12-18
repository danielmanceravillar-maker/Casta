// Bloque con título para las pestañas de Mi progreso
export default function Seccion({ titulo, extra, children, className = '', Icono }) {
  return (
    <section className={`card p-5 ${className}`}>
      {titulo && (
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="eyebrow flex items-center gap-2">{Icono && <Icono size={14} className="text-oro" />}{titulo}</h2>
          {extra}
        </div>
      )}
      {children}
    </section>
  )
}

// Variación respecto al periodo anterior (subir en verde, bajar en gris: sin dramas)
export function Variacion({ valor }) {
  if (valor === null || valor === undefined) return null
  if (valor === 0) return <span className="pildora bg-white/[.05] text-suave">=</span>
  return <span className={`pildora ${valor > 0 ? 'bg-progreso/12 text-progreso' : 'bg-white/[.05] text-suave'}`}>{valor > 0 ? '↑' : '↓'} {Math.abs(valor)} %</span>
}

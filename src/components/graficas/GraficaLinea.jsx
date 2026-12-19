import { useMemo, useRef, useState } from 'react'

// Gráfica de línea de una sola serie (dorado). Toca o pasa el dedo para ver cada punto.
export default function GraficaLinea({ puntos, unidad = 'kg', alto = 180, formatoX = fechaCorta, decimales = 1 }) {
  const ref = useRef(null)
  const [activo, setActivo] = useState(null)
  const ancho = 340, mx = 8, arriba = 16, abajo = 22

  const g = useMemo(() => {
    if (puntos.length === 0) return null
    const vals = puntos.map((p) => p.valor)
    let min = Math.min(...vals), max = Math.max(...vals)
    const margen = (max - min || max || 1) * 0.15
    min = Math.max(0, min - margen); max += margen
    const x = (i) => mx + (puntos.length === 1 ? (ancho - 2 * mx) / 2 : (i * (ancho - 2 * mx)) / (puntos.length - 1))
    const y = (v) => arriba + (1 - (v - min) / (max - min)) * (alto - arriba - abajo)
    const xy = puntos.map((p, i) => [x(i), y(p.valor)])
    const linea = xy.map(([a, b], i) => `${i ? 'L' : 'M'}${a},${b}`).join(' ')
    const area = `${linea} L${xy[xy.length - 1][0]},${alto - abajo} L${xy[0][0]},${alto - abajo} Z`
    return { xy, linea, area, min, max }
  }, [puntos, alto])

  if (!g) return <p className="py-8 text-center text-sm text-suave">Aún no hay datos.</p>

  function mover(e) {
    const r = ref.current.getBoundingClientRect()
    const cx = (((e.touches?.[0]?.clientX ?? e.clientX) - r.left) / r.width) * ancho
    let mejor = 0
    g.xy.forEach(([px], i) => { if (Math.abs(px - cx) < Math.abs(g.xy[mejor][0] - cx)) mejor = i })
    setActivo(mejor)
  }

  const sel = activo ?? puntos.length - 1
  const p = puntos[sel]
  return (
    <div className="relative">
      <div className="mb-1 flex items-baseline justify-between text-xs text-suave">
        <span className="capitalize">{formatoX(p.fecha)}</span>
        <span><b className="font-titulo text-base text-texto">{Number(p.valor).toFixed(decimales).replace('.', ',')}</b> {unidad}</span>
      </div>
      <svg ref={ref} viewBox={`0 0 ${ancho} ${alto}`} className="w-full touch-pan-y select-none" role="img"
        aria-label={`Evolución: de ${puntos[0].valor} a ${puntos[puntos.length - 1].valor} ${unidad}`}
        onMouseMove={mover} onTouchStart={mover} onTouchMove={mover} onMouseLeave={() => setActivo(null)}>
        <defs>
          <linearGradient id="relleno-oro" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--color-oro)' }} stopOpacity=".28" />
            <stop offset="1" style={{ stopColor: 'var(--color-oro)' }} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((t) => {
          const yy = arriba + t * (alto - arriba - abajo)
          return <line key={t} x1={mx} x2={ancho - mx} y1={yy} y2={yy} stroke="#26262B" strokeDasharray={t === 1 ? '' : '2 4'} />
        })}
        <path d={g.area} fill="url(#relleno-oro)" className="grafica-area" />
        <path d={g.linea} pathLength="1" fill="none" stroke="var(--color-oro)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="grafica-trazo" style={{ filter: 'drop-shadow(0 0 4px rgba(var(--oro-rgb),.35))' }} />
        <line x1={g.xy[sel][0]} x2={g.xy[sel][0]} y1={arriba} y2={alto - abajo} stroke="#8A8A93" strokeOpacity=".4" />
        {g.xy.map(([a, b], i) => (
          <circle key={i} className="grafica-punto" style={{ animationDelay: `${300 + (i / Math.max(1, g.xy.length - 1)) * 700}ms` }} cx={a} cy={b} r={i === sel ? 5 : 3} fill={i === sel ? 'var(--color-oro)' : '#141417'} stroke="var(--color-oro)" strokeWidth="2" />
        ))}
        <text x={mx} y={alto - 6} fill="#8A8A93" fontSize="10">{formatoX(puntos[0].fecha)}</text>
        <text x={ancho - mx} y={alto - 6} fill="#8A8A93" fontSize="10" textAnchor="end">{formatoX(puntos[puntos.length - 1].fecha)}</text>
      </svg>
    </div>
  )
}

export const fechaCorta = (f) => new Date(`${f}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })

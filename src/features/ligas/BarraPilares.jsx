import { PILARES } from './pilares.js'

// Barra fina apilada con los 4 pilares sobre un máximo de 1000 puntos (separadores de 2 px)
export default function BarraPilares({ p, max = 1000, alto = 'h-1.5' }) {
  return (
    <div className={`flex ${alto} w-full gap-[2px] overflow-hidden rounded-full bg-borde`}>
      {PILARES.map(({ clave, color }) => {
        const v = Number(p?.[clave] ?? 0)
        return v > 0 ? <span key={clave} className="h-full transition-all duration-700" style={{ width: `${(v / max) * 100}%`, background: color }} /> : null
      })}
    </div>
  )
}

export function Leyenda() {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-suave">
      {PILARES.map((p) => <span key={p.clave} className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: p.color }} />{p.texto}</span>)}
    </div>
  )
}

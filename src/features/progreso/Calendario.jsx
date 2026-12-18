import { fechaLocal, lunesDe, sumarDias } from '../../lib/calculos/progreso.js'

// Asistencia de las últimas 12 semanas: cada cuadrado es un día (dorado = entrenaste)
export default function Calendario({ fechas, semanas = 12 }) {
  const hoy = fechaLocal()
  const inicio = sumarDias(lunesDe(hoy), -7 * (semanas - 1))
  const dias = new Set(fechas)
  const total = [...dias].filter((f) => f >= inicio).length
  return (
    <div>
      <div className="grid grid-flow-col grid-rows-7 gap-[3px]" style={{ gridTemplateColumns: `repeat(${semanas}, minmax(0, 1fr))` }}>
        {Array.from({ length: semanas * 7 }, (_, i) => {
          const f = sumarDias(inicio, i)
          const futuro = f > hoy
          return <span key={f} title={f} className={`aspect-square rounded-[3px] ${futuro ? 'bg-transparent' : dias.has(f) ? 'bg-oro' : 'bg-borde/70'} ${f === hoy ? 'ring-1 ring-texto/60' : ''}`} />
        })}
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-suave"><span>Hace {semanas} semanas</span><span>{total} días entrenados</span><span>Hoy</span></div>
    </div>
  )
}

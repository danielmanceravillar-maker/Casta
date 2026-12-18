import { MEDALLAS } from './pilares.js'
import { fechaBonita, hoyMadrid } from './fechas.js'

const ORDEN = ['oro', 'plata', 'bronce', 'mvp', 'mayor_progreso', 'mas_constante']

// Historial de temporadas (4 semanas) con sus medallas
export default function Temporadas({ temporadas, alias }) {
  const hoy = hoyMadrid()
  return (
    <div className="space-y-3">
      <div className="card p-4 text-sm text-suave">
        <p className="eyebrow mb-2">Cómo se gana</p>
        Cada temporada dura <b className="text-texto">4 semanas</b>. Al terminar se reparten:
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          {ORDEN.map((k) => <span key={k} className="flex items-center gap-2 rounded-xl bg-white/[.03] px-2.5 py-2 text-texto"><span className="text-base">{MEDALLAS[k].emoji}</span>{MEDALLAS[k].texto}</span>)}
        </div>
        <p className="mt-3 text-xs">⭐ MVP = mejor semana individual. 📈 = más puntos de progreso. 🔥 = más puntos de constancia.</p>
      </div>
      {temporadas.map((t) => {
        const activa = t.estado === 'activa'
        const dias = Math.max(0, Math.round((new Date(`${t.fin}T12:00:00`) - new Date(`${hoy}T12:00:00`)) / 864e5))
        const medallas = [...(t.medallas_temporada ?? [])].sort((a, b) => ORDEN.indexOf(a.tipo) - ORDEN.indexOf(b.tipo))
        return (
          <section key={t.id} className={`card animar-entrada p-4 ${activa ? 'border-ligas/50' : ''}`}>
            <div className="flex items-baseline justify-between">
              <h3 className="font-titulo text-lg font-bold">Temporada {t.numero}</h3>
              <span className="text-xs text-suave">{fechaBonita(t.inicio)} – {fechaBonita(t.fin)}</span>
            </div>
            {activa ? (
              <>
                <p className="mt-1 flex items-center gap-2 text-sm text-ligas"><span className="latido h-2 w-2 rounded-full bg-ligas" />En juego · {dias === 0 ? 'termina hoy' : `quedan ${dias} días`}</p>
                <div className="barra mt-3"><span className="bg-ligas" style={{ width: `${Math.min(100, ((28 - dias) / 28) * 100)}%` }} /></div>
              </>
            ) : medallas.length ? (
              <ul className="mt-3 space-y-1.5">
                {medallas.map((m) => (
                  <li key={m.tipo + m.user_id} className="flex items-center justify-between rounded-xl bg-white/[.03] px-3 py-2 text-sm">
                    <span>{MEDALLAS[m.tipo].emoji} {MEDALLAS[m.tipo].texto}</span>
                    <span className="font-semibold">{alias[m.user_id] ?? 'Atleta'}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-1 text-sm text-suave">Sin puntos: no hubo medallas.</p>}
          </section>
        )
      })}
    </div>
  )
}

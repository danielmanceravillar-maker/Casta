import { MEDALLAS } from './pilares.js'
import { fechaBonita, hoyMadrid } from './fechas.js'

const ORDEN = ['oro', 'plata', 'bronce', 'mvp', 'mayor_progreso', 'mas_constante']

// Historial de temporadas (4 semanas) con sus medallas
export default function Temporadas({ temporadas, alias }) {
  const hoy = hoyMadrid()
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-borde bg-tarjeta p-4 text-sm text-suave">
        Cada temporada dura <b className="text-texto">4 semanas</b>. Al terminar se reparten:
        <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
          {ORDEN.map((k) => <span key={k}>{MEDALLAS[k].emoji} {MEDALLAS[k].texto}</span>)}
        </div>
        <p className="mt-2 text-xs">⭐ MVP = mejor semana individual. 📈 = más puntos de progreso. 🔥 = más puntos de constancia.</p>
      </div>
      {temporadas.map((t) => {
        const activa = t.estado === 'activa'
        const dias = Math.max(0, Math.round((new Date(`${t.fin}T12:00:00`) - new Date(`${hoy}T12:00:00`)) / 864e5))
        const medallas = [...(t.medallas_temporada ?? [])].sort((a, b) => ORDEN.indexOf(a.tipo) - ORDEN.indexOf(b.tipo))
        return (
          <section key={t.id} className={`animar-entrada rounded-2xl border p-4 ${activa ? 'border-ligas/50 bg-ligas/5' : 'border-borde bg-tarjeta'}`}>
            <div className="flex items-baseline justify-between">
              <h3 className="font-titulo font-semibold">Temporada {t.numero}</h3>
              <span className="text-xs text-suave">{fechaBonita(t.inicio)} – {fechaBonita(t.fin)}</span>
            </div>
            {activa ? (
              <p className="mt-1 text-sm text-ligas">En juego · {dias === 0 ? 'termina hoy' : `quedan ${dias} días`}</p>
            ) : medallas.length ? (
              <ul className="mt-3 space-y-1.5">
                {medallas.map((m) => (
                  <li key={m.tipo + m.user_id} className="flex items-center justify-between text-sm">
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

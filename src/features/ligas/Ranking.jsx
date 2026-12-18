import { useState } from 'react'
import { ChevronUp, ChevronDown } from 'lucide-react'
import BarraPilares, { Leyenda } from './BarraPilares.jsx'
import Desglose from './Desglose.jsx'

const COLOR_PUESTO = ['bg-oro text-fondo', 'bg-[#C9D1D9] text-fondo', 'bg-bronce text-fondo']

// Ranking en vivo: esta semana o la temporada completa. Toca a alguien para ver su desglose.
export default function Ranking({ miembros, puntos, semana, semanaAnterior, temporada, yo }) {
  const [vista, setVista] = useState('semana')
  const [detalle, setDetalle] = useState(null)

  const dePeriodo = (uid, desde, hasta) => puntos.filter((p) => p.user_id === uid && p.semana_inicio >= desde && p.semana_inicio <= hasta)
  const suma = (filas) => filas.reduce((a, p) => ({ progreso: a.progreso + p.progreso, consistencia: a.consistencia + p.consistencia,
    nutricion: a.nutricion + p.nutricion, bonus: a.bonus + p.bonus, total: a.total + p.total }), { progreso: 0, consistencia: 0, nutricion: 0, bonus: 0, total: 0 })

  const filas = miembros.map((m) => {
    const p = vista === 'semana' ? (dePeriodo(m.user_id, semana, semana)[0] ?? null) : suma(dePeriodo(m.user_id, temporada.inicio, temporada.fin))
    const ant = dePeriodo(m.user_id, semanaAnterior, semanaAnterior)[0]?.total ?? 0
    return { ...m, p, total: p?.total ?? 0, anterior: ant }
  }).sort((a, b) => b.total - a.total || a.alias.localeCompare(b.alias))
  const posAnterior = [...filas].sort((a, b) => b.anterior - a.anterior).map((f) => f.user_id)
  const max = vista === 'semana' ? 1000 : 4000

  return (
    <div>
      <div className="mb-3 flex rounded-xl border border-borde bg-tarjeta p-1 text-sm">
        {[['semana', 'Esta semana'], ['temporada', `Temporada ${temporada.numero}`]].map(([k, t]) => (
          <button key={k} onClick={() => setVista(k)} className={`flex-1 rounded-lg py-2 font-medium transition ${vista === k ? 'bg-ligas text-white' : 'text-suave'}`}>{t}</button>
        ))}
      </div>
      <div className="mb-3"><Leyenda /></div>
      <ol className="space-y-2">
        {filas.map((f, i) => {
          const subio = vista === 'semana' && f.anterior > 0 ? posAnterior.indexOf(f.user_id) - i : 0
          return (
            <li key={f.user_id} style={{ animationDelay: `${i * 60}ms` }} className="animar-entrada">
              <button onClick={() => f.p && vista === 'semana' && setDetalle(f)}
                className={`w-full rounded-2xl border p-4 text-left transition active:scale-[.99] ${f.user_id === yo ? 'border-oro/50 bg-oro/5' : 'border-borde bg-tarjeta'}`}>
                <div className="flex items-center gap-3">
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full font-titulo text-sm font-bold ${COLOR_PUESTO[i] ?? 'bg-borde text-suave'}`}>{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{f.alias}{f.user_id === yo && <span className="ml-1 text-xs text-oro">(tú)</span>}</span>
                    {subio !== 0 && <span className={`flex items-center text-[11px] ${subio > 0 ? 'text-progreso' : 'text-suave'}`}>
                      {subio > 0 ? <ChevronUp size={12} /> : <ChevronDown size={12} />}{Math.abs(subio)} vs. semana pasada</span>}
                  </span>
                  <span className="font-titulo text-2xl font-bold">{f.total}<span className="text-xs font-normal text-suave"> pts</span></span>
                </div>
                <div className="mt-3"><BarraPilares p={f.p} max={max} /></div>
              </button>
            </li>
          )
        })}
      </ol>
      {vista === 'semana' && <p className="mt-3 text-center text-[11px] text-suave">Toca a alguien para ver cómo ha conseguido sus puntos.</p>}
      {detalle && <Desglose alias={detalle.alias} p={detalle.p} onCerrar={() => setDetalle(null)} />}
    </div>
  )
}

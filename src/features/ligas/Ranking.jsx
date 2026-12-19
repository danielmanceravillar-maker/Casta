import { useState } from 'react'
import { ChevronUp, ChevronDown, Crown } from 'lucide-react'
import BarraPilares, { Leyenda } from './BarraPilares.jsx'
import Desglose from './Desglose.jsx'
import Pestanas from '../../components/Pestanas.jsx'
import { Contador } from '../../lib/ui/contar.jsx'
import Insignia from '../premium/Insignia.jsx'

// Metal de cada puesto del podio
const METAL = [
  { anillo: 'from-oro-claro via-oro to-oro-hondo', texto: 'text-oro', alto: 'h-24', peana: 'from-oro/25' },
  { anillo: 'from-[#EEF1F5] via-[#C9D1D9] to-[#7D858F]', texto: 'text-plata', alto: 'h-16', peana: 'from-plata/20' },
  { anillo: 'from-[#F0B98A] via-[#C98A55] to-[#7A4A25]', texto: 'text-bronce', alto: 'h-11', peana: 'from-bronce/20' },
]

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
  const abrir = (f) => f.p && vista === 'semana' && setDetalle(f)

  // Podio solo si hay al menos 3 personas; el orden visual es 2º · 1º · 3º
  const podio = filas.length >= 3 ? [filas[1], filas[0], filas[2]] : null
  const resto = podio ? filas.slice(3) : filas

  return (
    <div>
      <Pestanas className="mb-4" color="ligas" valor={vista} onCambio={setVista}
        opciones={[{ valor: 'semana', texto: 'Esta semana' }, { valor: 'temporada', texto: `Temporada ${temporada.numero}` }]} />

      {podio && (
        <div className="card relative mb-4 overflow-hidden px-3 pt-6 animar-entrada">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-20 mx-auto h-48 w-48 rounded-full bg-oro/20 blur-3xl" />
          <div className="relative grid grid-cols-3 items-end gap-2">
            {podio.map((f) => {
              const puesto = filas.indexOf(f)
              const m = METAL[puesto]
              const soyYo = f.user_id === yo
              return (
                <button key={f.user_id} onClick={() => abrir(f)} className="flex min-w-0 flex-col items-center active:scale-[.97] transition">
                  {puesto === 0 && <Crown size={20} className="mb-1 text-oro drop-shadow-[0_0_10px_rgba(var(--oro-rgb),.7)]" />}
                  <span className={`rounded-full bg-gradient-to-br p-[2px] ${m.anillo} ${puesto === 0 ? 'shadow-[0_0_28px_-4px_rgba(var(--oro-rgb),.6)]' : ''}`}>
                    <span className={`grid place-items-center rounded-full bg-elevada font-titulo font-bold ${puesto === 0 ? 'h-16 w-16 text-2xl' : 'h-12 w-12 text-lg'}`}>{f.alias[0]?.toUpperCase()}</span>
                  </span>
                  <span className={`mt-2 w-full truncate text-center text-[13px] font-semibold ${soyYo ? 'text-oro' : ''}`}>{soyYo ? 'Tú' : f.alias}<Insignia clave={f.insignia} /></span>
                  <span className={`cifra mt-0.5 ${puesto === 0 ? 'text-[26px] texto-oro' : 'text-lg'}`}>{f.total}</span>
                  <span className={`mt-2 grid w-full place-items-start justify-center rounded-t-xl border-x border-t border-white/5 bg-gradient-to-b to-transparent pt-1.5 ${m.alto} ${m.peana}`}>
                    <span className={`cifra text-xl ${m.texto}`}>{puesto + 1}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="mb-3"><Leyenda /></div>
      {podio && (
        <div className="mb-4 space-y-2">
          {[...podio].sort((a, b) => filas.indexOf(a) - filas.indexOf(b)).map((f) => (
            <div key={f.user_id} className="flex items-center gap-2 px-1 text-[11px] text-suave">
              <span className={`cifra w-4 ${METAL[filas.indexOf(f)].texto}`}>{filas.indexOf(f) + 1}</span>
              <span className="w-20 truncate">{f.user_id === yo ? 'Tú' : f.alias}</span>
              <div className="flex-1"><BarraPilares p={f.p} max={max} /></div>
            </div>
          ))}
        </div>
      )}
      <ol className="space-y-2">
        {resto.map((f) => {
          const i = filas.indexOf(f)
          const subio = vista === 'semana' && f.anterior > 0 ? posAnterior.indexOf(f.user_id) - i : 0
          const soyYo = f.user_id === yo
          return (
            <li key={f.user_id} style={{ animationDelay: `${i * 50}ms` }} className="animar-entrada">
              <button onClick={() => abrir(f)}
                className={`w-full rounded-2xl border p-4 text-left transition active:scale-[.99] ${soyYo ? 'border-oro/50 bg-oro/5' : 'border-borde bg-tarjeta'}`}>
                <div className="flex items-center gap-3">
                  <span className={`cifra w-7 shrink-0 text-center text-lg ${METAL[i]?.texto ?? 'text-tenue'}`}>{i + 1}</span>
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full font-titulo font-bold ${soyYo ? 'bg-oro text-fondo' : 'bg-elevada'}`}>{f.alias[0]?.toUpperCase()}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{f.alias}<Insignia clave={f.insignia} />{soyYo && <span className="ml-1.5 text-xs text-oro">tú</span>}</span>
                    {subio !== 0 ? <span className={`flex items-center text-[11px] ${subio > 0 ? 'text-progreso' : 'text-suave'}`}>
                      {subio > 0 ? <ChevronUp size={12} /> : <ChevronDown size={12} />}{Math.abs(subio)} {subio > 0 ? 'puestos arriba' : 'puestos abajo'}</span>
                      : <span className="text-[11px] text-tenue">{f.total ? `${Math.round((f.total / max) * 100)} % del máximo` : 'Sin puntos aún'}</span>}
                  </span>
                  <span className="text-right"><Contador valor={f.total} className="cifra block text-[26px]" /><span className="text-[10px] uppercase tracking-wider text-tenue">pts</span></span>
                </div>
                <div className="mt-3"><BarraPilares p={f.p} max={max} /></div>
              </button>
            </li>
          )
        })}
      </ol>
      {vista === 'semana' && <p className="mt-4 text-center text-[11px] text-tenue">Toca a alguien para ver cómo ha conseguido sus puntos.</p>}
      {detalle && <Desglose alias={detalle.alias} p={detalle.p} onCerrar={() => setDetalle(null)} />}
    </div>
  )
}

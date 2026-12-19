import { useState } from 'react'
import { Flag, Trophy, UserPlus, Dumbbell, Swords, Medal } from 'lucide-react'
import Hoja from '../../components/Hoja.jsx'
import Boton from '../../components/Boton.jsx'
import { MEDALLAS } from './pilares.js'
import { haceCuanto } from './fechas.js'
import * as api from './api.js'

export const EMOJIS = ['🔥', '💪', '👏', '😮']
const MOTIVOS = ['El peso no parece real', 'Repeticiones imposibles', 'Lo ha registrado por error', 'Otro motivo']

// Texto e icono de cada tipo de publicación
function contenido(item, alias, yo) {
  const d = item.datos ?? {}
  const quien = item.user_id === yo ? 'Tú' : alias
  switch (item.tipo) {
    case 'union': return { Icono: UserPlus, color: 'text-ligas bg-ligas/12', texto: <><b>{quien}</b> {item.user_id === yo ? 'te has unido' : 'se ha unido'} a la liga</> }
    case 'record': return { Icono: Trophy, color: 'text-oro bg-oro/12', destacado: true, texto: <><b>{quien}</b> {item.user_id === yo ? 'has batido' : 'ha batido'} su récord en <b>{d.ejercicio}</b>: {Math.round(d.rm)} kg{d.mejora > 0 && <span className="text-progreso"> (+{Number(d.mejora).toFixed(1)} %)</span>}</> }
    case 'supera': return { Icono: Swords, color: 'text-baja bg-baja/12', texto: d.rival_id === yo
      ? <><b>{alias}</b> ha superado tu récord en <b>{d.ejercicio}</b>. ¿Vas a dejarlo así?</>
      : <><b>{quien}</b> ha superado a <b>{d.rival}</b> en <b>{d.ejercicio}</b> (en proporción a su peso)</> }
    case 'medalla': { const m = MEDALLAS[d.medalla]; return { Icono: Medal, color: 'text-oro bg-oro/12', destacado: true, texto: <>{m?.emoji} <b>{quien}</b> {item.user_id === yo ? 'has ganado' : 'ha ganado'} <b>{m?.texto}</b> en la temporada {d.temporada}</> } }
    case 'entreno': return { Icono: Dumbbell, color: 'text-progreso bg-progreso/12', texto: <><b>{quien}</b> {item.user_id === yo ? 'has terminado' : 'ha terminado'} un entreno{d.series ? `: ${d.series} series` : ''}{d.minutos ? ` en ${d.minutos} min` : ''}{d.records ? ` y ${d.records} récord${d.records > 1 ? 's' : ''} 🏆` : ''}</> }
    default: return { Icono: Dumbbell, color: 'text-suave bg-white/5', texto: <><b>{quien}</b> ha publicado algo</> }
  }
}

// Feed de la liga con reacciones y botón de reportar registros sospechosos
export default function Feed({ items, alias, yo, ligaId, onCambio }) {
  const [reporte, setReporte] = useState(null)
  const [motivo, setMotivo] = useState(MOTIVOS[0])
  const [detalle, setDetalle] = useState('')
  const [estado, setEstado] = useState(null)

  async function reaccionar(item, emoji) {
    const mia = item.reacciones?.find((r) => r.user_id === yo)?.emoji
    try { await api.reaccionar(item.id, yo, emoji, mia); onCambio() } catch (e) { setEstado({ error: e.message }) }
  }

  async function enviarReporte() {
    try {
      await api.reportar(reporte.datos.serie_id, ligaId, motivo === 'Otro motivo' ? (detalle.trim() || 'Otro motivo') : `${motivo}${detalle.trim() ? `: ${detalle.trim()}` : ''}`, yo)
      setEstado({ ok: 'Reporte enviado. El creador de la liga lo revisará.' })
    } catch (e) { setEstado({ error: e.message }) }
  }

  if (!items.length) return (
    <div className="card p-8 text-center">
      <span className="icono-chip mx-auto h-12 w-12 text-ligas"><Swords size={22} /></span>
      <p className="mt-3 font-titulo font-semibold">Todo empieza aquí</p>
      <p className="mt-1 text-sm text-suave">Aquí aparecerán los récords, entrenos y medallas de la liga.</p>
    </div>
  )

  return (
    <>
      <ul className="space-y-2">
        {items.map((item, i) => {
          const { Icono, color, texto, destacado } = contenido(item, alias[item.user_id] ?? 'Atleta', yo)
          const mia = item.reacciones?.find((r) => r.user_id === yo)?.emoji
          const cuenta = EMOJIS.map((e) => [e, item.reacciones?.filter((r) => r.emoji === e).length ?? 0])
          return (
            <li key={item.id} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }} className={`animar-entrada p-4 ${destacado ? 'card-oro' : 'card'}`}>
              <div className="flex gap-3">
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[14px] ${color}`}><Icono size={18} /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug">{texto}</p>
                  <p className="mt-1 text-[11px] text-tenue">{haceCuanto(item.creado_en)}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-1.5 pl-[52px]">
                {cuenta.map(([e, n]) => (
                  <button key={e} onClick={() => reaccionar(item, e)} aria-label={`Reaccionar ${e}`}
                    className={`flex h-8 items-center gap-1 rounded-full border px-2.5 text-sm transition active:scale-90 ${mia === e ? 'border-oro/60 bg-oro/15 shadow-[0_0_14px_-4px_rgba(var(--oro-rgb),.6)]' : 'border-borde bg-capa'}`}>
                    <span>{e}</span>{n > 0 && <span className="text-xs text-suave">{n}</span>}
                  </button>
                ))}
                {item.tipo === 'record' && item.user_id !== yo && item.datos?.serie_id && (
                  <button onClick={() => { setReporte(item); setEstado(null); setDetalle(''); setMotivo(MOTIVOS[0]) }} aria-label="Reportar"
                    className="ml-auto grid h-8 w-8 place-items-center rounded-full text-suave active:text-baja"><Flag size={15} /></button>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      {reporte && (
        <Hoja titulo="Reportar registro" onCerrar={() => setReporte(null)}>
          <div className="space-y-3 pb-2">
            <p className="text-sm text-suave">¿Crees que este récord de <b className="text-texto">{alias[reporte.user_id]}</b> en {reporte.datos.ejercicio} ({Math.round(reporte.datos.rm)} kg) no es real? El creador de la liga lo revisará. Es anónimo para el resto.</p>
            {estado?.ok ? <p className="rounded-xl border border-progreso/40 p-3 text-sm text-progreso">{estado.ok}</p> : <>
              <div className="space-y-2">
                {MOTIVOS.map((m) => (
                  <button key={m} onClick={() => setMotivo(m)} className={`w-full rounded-xl border p-3.5 text-left text-sm font-medium transition ${motivo === m ? 'border-oro bg-oro/10 text-texto' : 'border-borde bg-capa text-suave'}`}>{m}</button>
                ))}
              </div>
              <textarea value={detalle} onChange={(e) => setDetalle(e.target.value.slice(0, 200))} rows={2} placeholder="Detalles (opcional)"
                className="w-full rounded-xl border border-borde bg-capa p-3 text-sm outline-none focus:border-oro focus:ring-4 focus:ring-oro/10" />
              {estado?.error && <p className="text-sm text-baja">{estado.error}</p>}
              <Boton onClick={enviarReporte}><Flag size={16} /> Enviar reporte</Boton>
            </>}
          </div>
        </Hoja>
      )}
    </>
  )
}

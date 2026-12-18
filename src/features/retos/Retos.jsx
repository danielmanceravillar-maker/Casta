import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, Trophy, Users, CalendarClock, ChevronRight, CheckCircle2, Info } from 'lucide-react'
import { usePlan } from '../../lib/plan.jsx'
import { estiloMarca } from '../../lib/ui/marca.js'
import Cargando from '../../components/Cargando.jsx'
import { misRetos, TIPOS, diasRestantes } from './api.js'

// Lista de retos patrocinados que puedo ver (según mi provincia y gimnasio)
export default function Retos() {
  const { ajustes, esAdmin } = usePlan()
  const [lista, setLista] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => { misRetos().then(setLista).catch((e) => setError(e.message)) }, [])

  const activos = (lista ?? []).filter((x) => x.reto.estado === 'activo')
  const pasados = (lista ?? []).filter((x) => x.reto.estado !== 'activo')
  return (
    <div className="space-y-4 pb-6">
      <Link to="/progreso" className="inline-flex items-center gap-2 text-sm text-suave"><span className="icono-chip h-9 w-9"><ChevronLeft size={18} /></span> Mi progreso</Link>
      <div>
        <p className="eyebrow text-oro/80">Patrocinados</p>
        <h1 className="font-titulo text-[30px] font-bold leading-tight">Retos</h1>
        <p className="mt-1 text-sm text-suave">Retos de marcas con premio. Cuentan tus entrenos normales: no tienes que hacer nada especial.</p>
      </div>
      {!ajustes.retos_activos && esAdmin && <p className="rounded-xl border border-oro/30 bg-oro/5 p-3 text-xs text-oro">Solo lo ves tú: el interruptor «Retos patrocinados» está apagado.</p>}
      {error && <p className="rounded-xl border border-baja/40 p-3 text-sm text-baja">{error}</p>}
      {!lista && !error && <Cargando />}
      {lista && lista.length === 0 && (
        <div className="card p-8 text-center">
          <span className="icono-chip mx-auto h-12 w-12 text-oro"><Trophy size={22} /></span>
          <p className="mt-3 font-semibold">Ahora mismo no hay retos</p>
          <p className="mt-1 text-sm text-suave">Cuando una marca lance uno para ti, aparecerá aquí.</p>
        </div>
      )}
      <div className="escalonar space-y-3">{activos.map((x) => <TarjetaReto key={x.reto.id} x={x} />)}</div>
      {pasados.length > 0 && (
        <>
          <p className="eyebrow pt-2">Terminados</p>
          <div className="space-y-3 opacity-75">{pasados.map((x) => <TarjetaReto key={x.reto.id} x={x} />)}</div>
        </>
      )}
      <p className="flex gap-2 text-[11px] text-tenue"><Info size={13} className="shrink-0" /> Los retos no dan puntos de liga ni cambian ninguna clasificación. La marca solo recibe números de conjunto, nunca tus datos.</p>
    </div>
  )
}

export function LogoPatrocinador({ p, tam = 'h-11 w-11' }) {
  if (p?.logo_url) return <img src={p.logo_url} alt={p.nombre} className={`${tam} shrink-0 rounded-xl bg-white object-contain p-1`} />
  return <span className={`${tam} grid shrink-0 place-items-center rounded-xl bg-oro/15 font-titulo text-lg font-bold text-oro`}>{p?.nombre?.[0] ?? '?'}</span>
}

export function TarjetaReto({ x }) {
  const { reto: r, patrocinador: p, mia } = x
  const tipo = TIPOS[r.tipo]
  const pct = mia ? Math.min(100, Math.round((Number(mia.progreso) / Number(r.objetivo)) * 100)) : 0
  const quedan = diasRestantes(r.fin)
  return (
    <Link to={`/retos/${r.id}`} style={estiloMarca(p?.color)} className="card block overflow-hidden">
      <span className="block h-1 bg-oro" aria-hidden="true" />
      <div className="p-4">
        <div className="flex items-center gap-3">
          <LogoPatrocinador p={p} />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-oro">{p?.nombre}</p>
            <p className="truncate font-titulo text-base font-bold">{r.titulo}</p>
          </div>
          <ChevronRight size={18} className="text-tenue" />
        </div>
        <p className="mt-2 text-sm text-suave">{tipo?.frase(Number(r.objetivo))}{r.premio ? ` · ${r.premio}` : ''}</p>
        {mia && (
          <div className="mt-3">
            <div className="flex justify-between text-xs"><span className="text-suave">{mia.completado_en ? <span className="flex items-center gap-1 text-progreso"><CheckCircle2 size={13} /> ¡Completado!</span> : 'Tu progreso'}</span>
              <span className="tabular-nums">{Number(mia.progreso).toLocaleString('es-ES')} / {Number(r.objetivo).toLocaleString('es-ES')} {tipo?.unidad}</span></div>
            <div className="barra mt-1.5"><span className="bg-oro" style={{ width: `${pct}%` }} /></div>
          </div>
        )}
        <div className="mt-3 flex gap-4 text-[11px] text-suave">
          <span className="flex items-center gap-1"><Users size={12} /> {x.participantes} {x.participantes === 1 ? 'persona' : 'personas'}</span>
          <span className="flex items-center gap-1"><CalendarClock size={12} /> {r.estado !== 'activo' ? 'Terminado' : quedan === 0 ? 'Último día' : `Quedan ${quedan} días`}</span>
          {!mia && r.estado === 'activo' && <span className="ml-auto font-semibold text-oro">Unirme</span>}
        </div>
      </div>
    </Link>
  )
}

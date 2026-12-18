import { useMemo, useState } from 'react'
import { Trophy } from 'lucide-react'
import * as P from '../../lib/calculos/progreso.js'
import { etiquetaFuerza } from '../../lib/calculos/fuerza.js'
import GraficaLinea, { fechaCorta } from '../../components/graficas/GraficaLinea.jsx'
import Seccion from './Seccion.jsx'
import EstadisticasAvanzadas from '../premium/EstadisticasAvanzadas.jsx'

export default function PestanaFuerza({ datos }) {
  const { series, tests, perfil } = datos
  // Ejercicios con datos, los más usados primero
  const ejercicios = useMemo(() => {
    const m = {}
    for (const x of [...tests, ...series]) m[x.ejercicio_id] = { id: x.ejercicio_id, nombre: x.nombre, n: (m[x.ejercicio_id]?.n ?? 0) + 1 }
    return Object.values(m).sort((a, b) => b.n - a.n)
  }, [series, tests])
  const [sel, setSel] = useState(ejercicios[0]?.id)

  const puntos = sel ? P.evolucionRM(series, tests, sel) : []
  const mejor = puntos.length ? Math.max(...puntos.map((p) => p.valor)) : 0
  const mejora = P.mejoraPorcentaje(puntos)
  const records = series.filter((s) => s.es_record).sort((a, b) => b.fecha.localeCompare(a.fecha))
  const fr = Number(perfil.fuerza_relativa_base ?? 0)

  return (
    <div className="space-y-4">
      <Seccion titulo="Fuerza relativa inicial" extra={<span className="rounded-full bg-oro/15 px-2 py-0.5 text-[11px] font-semibold text-oro">{etiquetaFuerza(fr)}</span>}>
        <p className="cifra texto-oro text-[52px]">{Math.round(fr)}</p>
        <p className="mt-1 text-xs text-suave">Compara tu fuerza con la de cualquiera, sea cual sea su peso o sexo.</p>
      </Seccion>

      <Seccion titulo="Evolución del máximo estimado">
        {ejercicios.length === 0 ? <p className="text-sm text-suave">Registra entrenos para ver tu evolución.</p> : (
          <>
            <div className="-mx-5 mb-4 flex gap-2 overflow-x-auto px-5">
              {ejercicios.map((e) => (
                <button key={e.id} onClick={() => setSel(e.id)}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-xs ${sel === e.id ? 'border-oro bg-oro/10 text-oro' : 'border-borde text-suave'}`}>{e.nombre}</button>
              ))}
            </div>
            <GraficaLinea puntos={puntos} />
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <Mini t="Inicio" v={puntos[0] ? puntos[0].valor.toFixed(1).replace('.', ',') : '—'} />
              <Mini t="Mejor" v={mejor.toFixed(1).replace('.', ',')} oro />
              <Mini t="Mejora" v={`${mejora > 0 ? '+' : ''}${String(mejora).replace('.', ',')} %`} verde={mejora > 0} />
            </div>
          </>
        )}
      </Seccion>

      <EstadisticasAvanzadas puntos={puntos} nombre={ejercicios.find((e) => e.id === sel)?.nombre} series={series} tests={tests} />

      <Seccion titulo="Récords personales" extra={<span className="text-[11px] text-suave">{records.length}</span>}>
        {records.length === 0 ? <p className="text-sm text-suave">Supera tu test inicial para conseguir tu primer récord.</p> : (
          <ul className="space-y-2">
            {records.slice(0, 15).map((r, i) => (
              <li key={i} className="flex items-center gap-3 text-sm">
                <Trophy size={15} className="text-oro" />
                <span className="flex-1">{r.nombre}</span>
                <span className="text-xs text-suave">{fechaCorta(r.fecha)}</span>
                <b className="font-titulo">{r.rm.toFixed(1)} kg</b>
              </li>
            ))}
          </ul>
        )}
      </Seccion>
    </div>
  )
}

function Mini({ t, v, oro, verde }) {
  return (
    <div className="rounded-xl border border-white/5 bg-capa p-2.5">
      <p className="eyebrow">{t}</p>
      <p className={`mt-0.5 font-titulo font-semibold ${oro ? 'text-oro' : verde ? 'text-progreso' : ''}`}>{v}</p>
    </div>
  )
}

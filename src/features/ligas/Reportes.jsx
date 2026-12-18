import { useEffect, useState } from 'react'
import { ShieldCheck, Ban, Check } from 'lucide-react'
import Cargando from '../../components/Cargando.jsx'
import { haceCuanto } from './fechas.js'
import * as api from './api.js'

const ESTADO = { pendiente: ['Pendiente', 'text-oro'], aprobado: ['Anulado', 'text-baja'], rechazado: ['Válido', 'text-progreso'] }

// Solo para el creador de la liga: revisar registros reportados
export default function Reportes({ ligaId, onCambio }) {
  const [lista, setLista] = useState(null)
  const [error, setError] = useState(null)
  const cargar = () => api.reportesLiga(ligaId).then(setLista).catch((e) => setError(e.message))
  useEffect(() => { cargar() }, [ligaId]) // eslint-disable-line react-hooks/exhaustive-deps

  async function resolver(r, anular) {
    try { await api.resolverReporte(r.id, anular); await cargar(); onCambio?.(); api.recalcularPuntos() } catch (e) { setError(e.message) }
  }

  if (!lista && !error) return <Cargando />
  return (
    <div className="space-y-3">
      <p className="rounded-2xl border border-borde bg-tarjeta p-4 text-sm text-suave">
        <ShieldCheck size={16} className="mr-1 inline text-oro" />Como creador de la liga, decides. Si <b className="text-texto">anulas</b> un registro, deja de contar para los puntos y el ranking (la persona lo sigue viendo en su historial).
      </p>
      {error && <p className="text-sm text-baja">{error}</p>}
      {lista?.length === 0 && <p className="p-6 text-center text-sm text-suave">No hay reportes. Todo limpio. ✨</p>}
      {lista?.map((r) => {
        const [txt, color] = ESTADO[r.estado] ?? ESTADO.pendiente
        const ratio = r.peso_corporal_kg ? (r.rm_estimado / r.peso_corporal_kg).toFixed(2) : null
        return (
          <section key={r.id} className="animar-entrada rounded-2xl border border-borde bg-tarjeta p-4">
            <div className="flex items-baseline justify-between">
              <p className="font-semibold">{r.autor} · {r.ejercicio}</p>
              <span className={`text-xs font-semibold ${color}`}>{txt}</span>
            </div>
            <p className="mt-1 text-sm">{Number(r.peso_kg)} kg × {r.repeticiones} reps → 1RM {Math.round(r.rm_estimado)} kg
              {ratio && <span className="text-suave"> ({ratio}× su peso)</span>}</p>
            <p className="mt-2 rounded-xl bg-fondo p-3 text-sm text-suave">“{r.motivo}” <span className="text-[11px]">— {r.reporta}, {haceCuanto(r.creado_en)}</span></p>
            {r.estado === 'pendiente' && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button onClick={() => resolver(r, true)} className="flex items-center justify-center gap-1.5 rounded-xl border border-baja/50 py-2.5 text-sm font-semibold text-baja"><Ban size={15} /> Anular</button>
                <button onClick={() => resolver(r, false)} className="flex items-center justify-center gap-1.5 rounded-xl border border-progreso/50 py-2.5 text-sm font-semibold text-progreso"><Check size={15} /> Es válido</button>
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}

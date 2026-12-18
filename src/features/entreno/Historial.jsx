import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Trophy, Dumbbell } from 'lucide-react'
import TituloSeccion from '../../components/TituloSeccion.jsx'
import Cargando from '../../components/Cargando.jsx'
import { volumen } from '../../lib/calculos/entreno.js'
import { historial } from './api.js'

export const formatoFecha = (f) =>
  new Date(`${f}T12:00:00`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })

// Lista de entrenamientos anteriores
export default function Historial() {
  const [lista, setLista] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => { historial().then(setLista).catch((e) => setError(e.message)) }, [])

  if (error) return <p className="text-sm text-baja">{error}</p>
  if (!lista) return <Cargando />
  return (
    <>
      <TituloSeccion antetitulo="Tu bitácora" titulo="Historial" subtitulo={`${lista.length} entrenamientos`} />
      {lista.length === 0 && (
        <div className="card p-8 text-center">
          <span className="icono-chip mx-auto h-12 w-12 text-oro"><Dumbbell size={22} /></span>
          <p className="mt-3 font-titulo font-semibold">Tu historia empieza hoy</p>
          <p className="mt-1 text-sm text-suave">Pulsa el botón dorado del centro para tu primer entreno.</p>
        </div>
      )}
      <ul className="escalonar space-y-2.5">
        {lista.map((e) => {
          const ejercicios = new Set(e.series.map((s) => s.ejercicio_id)).size
          const records = e.series.filter((s) => s.es_record).length
          return (
            <li key={e.id}>
              <Link to={`/entrenos/${e.id}`} className={`flex items-center gap-3.5 p-4 transition active:scale-[.99] ${records > 0 ? 'card-oro' : 'card'}`}>
                <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${records > 0 ? 'bg-oro/15 text-oro' : 'bg-white/5 text-suave'}`}><Dumbbell size={20} /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-titulo font-semibold capitalize">{formatoFecha(e.fecha)}</p>
                  <p className="mt-0.5 text-xs text-suave">
                    {ejercicios} ejercicios · {e.series.length} series · {volumen(e.series).toLocaleString('es-ES')} kg
                    {e.duracion_min ? ` · ${e.duracion_min} min` : ''}
                  </p>
                </div>
                {records > 0 && <span className="pildora bg-oro/15 text-oro"><Trophy size={12} />{records}</span>}
                <ChevronRight size={18} className="text-tenue" />
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Trophy } from 'lucide-react'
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
      <TituloSeccion titulo="Historial" subtitulo={`${lista.length} entrenamientos`} />
      {lista.length === 0 && <p className="text-sm text-suave">Aún no has registrado ningún entreno. Pulsa "Entrenar" para empezar.</p>}
      <ul className="space-y-2">
        {lista.map((e) => {
          const ejercicios = new Set(e.series.map((s) => s.ejercicio_id)).size
          const records = e.series.filter((s) => s.es_record).length
          return (
            <li key={e.id}>
              <Link to={`/entrenos/${e.id}`} className="flex items-center gap-3 rounded-2xl border border-borde bg-tarjeta p-4 active:border-oro/50">
                <div className="flex-1">
                  <p className="font-medium capitalize">{formatoFecha(e.fecha)}</p>
                  <p className="mt-0.5 text-xs text-suave">
                    {ejercicios} ejercicios · {e.series.length} series · {volumen(e.series).toLocaleString('es-ES')} kg
                    {e.duracion_min ? ` · ${e.duracion_min} min` : ''}
                  </p>
                </div>
                {records > 0 && <span className="flex items-center gap-1 rounded-full bg-oro/15 px-2 py-1 text-xs font-semibold text-oro"><Trophy size={12} />{records}</span>}
                <ChevronRight size={18} className="text-suave" />
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}

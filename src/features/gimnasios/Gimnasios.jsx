import { useEffect, useState } from 'react'
import { MapPin, Lock, CheckCircle2 } from 'lucide-react'
import { supabase } from '../../lib/supabase.js'
import { REGLAS } from '../../config/features.js'
import Tarjeta from '../../components/Tarjeta.jsx'
import TituloSeccion from '../../components/TituloSeccion.jsx'
import SelectorProvincia from './SelectorProvincia.jsx'

export default function Gimnasios() {
  const [provincias, setProvincias] = useState([])
  const [elegida, setElegida] = useState(41) // Sevilla
  const [gimnasios, setGimnasios] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    supabase.from('provincias_estado').select('*').order('orden').order('nombre')
      .then(({ data, error }) => (error ? setError(error.message) : setProvincias(data)))
  }, [])

  useEffect(() => {
    supabase.from('gimnasios').select('id, nombre, logo_url').eq('provincia_id', elegida).eq('activo', true).order('nombre')
      .then(({ data }) => setGimnasios(data ?? []))
  }, [elegida])

  const provincia = provincias.find((p) => p.id === elegida)
  const activa = provincia?.estado === 'activa'
  const meta = REGLAS.gimnasiosParaActivarProvincia
  const apuntados = Number(provincia?.gimnasios ?? 0)

  return (
    <>
      <TituloSeccion titulo="Gimnasios" subtitulo="La liga de gimnasios de tu provincia." />

      <SelectorProvincia provincias={provincias} valor={elegida} onCambio={setElegida} />
      {error && <p className="mt-3 text-sm text-baja">No se pudieron cargar las provincias: {error}</p>}

      {provincia && (
        <Tarjeta className="mt-4" key={provincia.id}>
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 font-titulo text-xl font-semibold">
              <MapPin size={18} className="text-oro" /> {provincia.nombre}
            </p>
            <span className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
              activa ? 'bg-progreso/15 text-progreso' : 'bg-oro/15 text-oro'}`}>
              {activa ? <CheckCircle2 size={14} /> : <Lock size={14} />}
              {activa ? 'Activa' : 'En desbloqueo'}
            </span>
          </div>

          {!activa && (
            <>
              <p className="mt-4 text-sm text-suave">
                <span className="font-titulo text-2xl font-bold text-texto">{apuntados}</span> de {meta} gimnasios apuntados
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-borde">
                <div className="h-full rounded-full bg-oro transition-all duration-700"
                  style={{ width: `${Math.min(100, (apuntados / meta) * 100)}%` }} />
              </div>
              <p className="mt-3 text-xs text-suave">La liga se activa al llegar a {meta} gimnasios.</p>
            </>
          )}
        </Tarjeta>
      )}

      <h2 className="mt-8 mb-3 text-xs font-semibold uppercase tracking-widest text-suave">Gimnasios</h2>
      {gimnasios.length === 0 ? (
        <p className="text-sm text-suave">Todavía no hay gimnasios en esta provincia.</p>
      ) : (
        <ul className="space-y-2">
          {gimnasios.map((g) => (
            <li key={g.id} className="rounded-xl border border-borde bg-tarjeta px-4 py-3 text-sm">{g.nombre}</li>
          ))}
        </ul>
      )}
    </>
  )
}

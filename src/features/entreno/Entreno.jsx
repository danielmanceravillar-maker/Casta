import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Timer } from 'lucide-react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import { kcalEstimadas } from '../../lib/calculos/entreno.js'
import Boton from '../../components/Boton.jsx'
import Cargando from '../../components/Cargando.jsx'
import TarjetaEjercicio from './TarjetaEjercicio.jsx'
import SelectorEjercicio from './SelectorEjercicio.jsx'
import AvisoRecord from './AvisoRecord.jsx'
import * as api from './api.js'
import { publicarEnMisLigas, recalcularPuntos } from '../ligas/api.js'
import { leerActivo, guardarActivo, borrarActivo } from './activo.js'

// Pantalla de entreno en curso. Diseñada para usarse con una mano en el gimnasio.
export default function Entreno() {
  const { usuario } = useAuth()
  const navegar = useNavigate()
  const [cargando, setCargando] = useState(true)
  const [catalogo, setCatalogo] = useState([])
  const [recientes, setRecientes] = useState([])
  const [admin, setAdmin] = useState(false)
  const [pesoCorporal, setPesoCorporal] = useState(0)
  const [activo, setActivo] = useState(() => {
    const a = leerActivo()
    return a?.id ? a : { id: null, ejercicioIds: a?.ejercicioIds ?? [], inicio: Date.now() }
  })
  const [series, setSeries] = useState([])
  const [selector, setSelector] = useState(false)
  const [aviso, setAviso] = useState(null)
  const [error, setError] = useState(null)
  const [, forzar] = useState(0)

  // Carga inicial: catálogo, recientes, peso corporal y, si existe, el entreno en curso
  useEffect(() => {
    (async () => {
      try {
        const [lista, rec, esAdmin, perfil] = await Promise.all([
          api.listarEjercicios(), api.ejerciciosRecientes(), api.soyAdmin(usuario.id),
          supabase.from('perfiles').select('peso_kg').eq('id', usuario.id).single(),
        ])
        setCatalogo(lista); setRecientes(rec); setAdmin(esAdmin); setPesoCorporal(Number(perfil.data?.peso_kg ?? 0))
        if (activo.id) {
          const e = await api.leerEntreno(activo.id).catch(() => null)
          if (e) {
            setSeries(e.series)
            const ids = [...new Set([...e.series.map((s) => s.ejercicio_id), ...activo.ejercicioIds])]
            const extra = e.series.map((s) => s.ejercicios).filter((ej) => !lista.some((x) => x.id === ej.id))
            if (extra.length) setCatalogo([...lista, ...extra])
            actualizarActivo({ ...activo, ejercicioIds: ids })
          } else actualizarActivo({ id: null, ejercicioIds: [], inicio: Date.now() })
        }
      } catch (err) { setError(err.message) }
      setCargando(false)
    })()
    const reloj = setInterval(() => forzar((n) => n + 1), 30000)
    return () => clearInterval(reloj)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function actualizarActivo(nuevo) { setActivo(nuevo); guardarActivo(nuevo) }

  function elegir(ej) {
    setSelector(false)
    if (!activo.ejercicioIds.includes(ej.id)) actualizarActivo({ ...activo, ejercicioIds: [...activo.ejercicioIds, ej.id] })
    setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }), 100)
  }

  async function anadir(ej, peso, reps) {
    try {
      let id = activo.id
      if (!id) { // el entreno se crea al guardar la primera serie
        id = (await api.crearEntreno(usuario.id)).id
        actualizarActivo({ ...activo, id, inicio: Date.now() })
      }
      const serie = await api.anadirSerie({
        entrenamiento_id: id, user_id: usuario.id, ejercicio_id: ej.id,
        orden: series.filter((s) => s.ejercicio_id === ej.id).length + 1,
        peso_kg: peso, peso_corporal_kg: ej.usa_peso_corporal ? pesoCorporal : null, repeticiones: reps,
      })
      setSeries((s) => [...s, serie])
      if (serie.es_record) {
        setAviso({ clave: serie.id, nombre: ej.nombre, rm: Number(serie.rm_estimado).toFixed(1) })
        navigator.vibrate?.([30, 40, 60])
      }
    } catch (err) { setError(err.message) }
  }

  async function borrar(serie) {
    try { await api.borrarSerie(serie.id); setSeries((s) => s.filter((x) => x.id !== serie.id)) }
    catch (err) { setError(err.message) }
  }

  async function terminar() {
    if (activo.id && series.length > 0) {
      const minutos = Math.max(1, Math.round((Date.now() - activo.inicio) / 60000))
      await api.actualizarEntreno(activo.id, { duracion_min: Math.min(minutos, 600), kcal_estimadas: kcalEstimadas(minutos, pesoCorporal) })
      borrarActivo()
      // Avisa a mis ligas y recalcula los puntos (sin bloquear si falla)
      publicarEnMisLigas(usuario.id, 'entreno', { series: series.length, minutos, records: series.filter((s) => s.es_record).length, entreno_id: activo.id })
        .then(recalcularPuntos).catch(() => {})
      navegar(`/entrenos/${activo.id}`, { replace: true })
    } else {
      if (activo.id) await api.borrarEntreno(activo.id).catch(() => {})
      borrarActivo()
      navegar('/progreso', { replace: true })
    }
  }

  function cambioLista(tipo, ej) {
    if (tipo === 'guardado') setCatalogo((c) => [...c.filter((x) => x.id !== ej.id), ej].sort((a, b) => a.nombre.localeCompare(b.nombre)))
    if (tipo === 'borrado') setCatalogo((c) => c.filter((x) => x.id !== ej.id))
  }

  if (cargando) return <Cargando />
  const minutos = Math.round((Date.now() - activo.inicio) / 60000)
  const enEntreno = activo.ejercicioIds.map((id) => catalogo.find((e) => e.id === id)).filter(Boolean)

  return (
    <>
      <AvisoRecord aviso={aviso} />
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="font-titulo text-2xl font-bold">Entreno de hoy</h1>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-suave"><Timer size={13} /> {activo.id ? `${minutos} min` : 'Empieza añadiendo un ejercicio'}</p>
        </div>
        <button onClick={terminar} className="rounded-xl border border-oro/50 px-4 py-2 text-sm font-semibold text-oro">Terminar</button>
      </div>

      {error && <p className="mb-3 rounded-xl border border-baja/40 p-3 text-sm text-baja" onClick={() => setError(null)}>{error}</p>}

      <div className="space-y-3">
        {enEntreno.map((ej) => (
          <TarjetaEjercicio key={ej.id} ejercicio={ej} pesoCorporal={pesoCorporal}
            series={series.filter((s) => s.ejercicio_id === ej.id)} onAnadir={anadir} onBorrar={borrar} />
        ))}
      </div>

      <Boton variante="borde" className="mt-4 border-dashed py-4 text-oro" onClick={() => setSelector(true)}>
        <Plus size={18} /> Añadir ejercicio
      </Boton>

      {selector && (
        <SelectorEjercicio ejercicios={catalogo} recientes={recientes} userId={usuario.id} admin={admin}
          onElegir={elegir} onCerrar={() => setSelector(false)} onCambioLista={cambioLista} />
      )}
    </>
  )
}

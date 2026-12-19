import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Flag, Layers, Weight, Trophy, Dumbbell } from 'lucide-react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import { kcalEstimadas } from '../../lib/calculos/entreno.js'
import Boton from '../../components/Boton.jsx'
import Cargando from '../../components/Cargando.jsx'
import TarjetaEjercicio from './TarjetaEjercicio.jsx'
import SelectorEjercicio from './SelectorEjercicio.jsx'
import AvisoRecord from './AvisoRecord.jsx'
import Descanso, { duracionDescanso, guardarDuracion } from './Descanso.jsx'
import { volumen } from '../../lib/calculos/entreno.js'
import { vibrar } from '../../lib/ui/contar.jsx'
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
  const [descanso, setDescanso] = useState(null) // momento en que termina el descanso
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
    const reloj = setInterval(() => forzar((n) => n + 1), 1000)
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
      vibrar(15)
      setDescanso(Date.now() + duracionDescanso() * 1000)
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
  const segundos = activo.id ? Math.max(0, Math.floor((Date.now() - activo.inicio) / 1000)) : 0
  const reloj = `${Math.floor(segundos / 3600) ? `${Math.floor(segundos / 3600)}:` : ''}${String(Math.floor((segundos % 3600) / 60)).padStart(2, '0')}:${String(segundos % 60).padStart(2, '0')}`
  const enEntreno = activo.ejercicioIds.map((id) => catalogo.find((e) => e.id === id)).filter(Boolean)
  const records = series.filter((s) => s.es_record).length

  function cambiarDescanso(d) {
    const nueva = Math.min(600, Math.max(15, duracionDescanso() + d))
    guardarDuracion(nueva)
    setDescanso((f) => (f ? f + d * 1000 : f))
  }

  return (
    <>
      <AvisoRecord aviso={aviso} />

      <div className="mb-5 flex items-end justify-between gap-3 animar-entrada">
        <div>
          <p className="eyebrow flex items-center gap-2 text-oro/90">
            <span className={`h-2 w-2 rounded-full ${activo.id ? 'bg-baja shadow-[0_0_10px_rgba(229,72,77,.9)] animate-pulse' : 'bg-tenue'}`} />
            {activo.id ? 'Entreno en curso' : 'Nuevo entreno'}
          </p>
          <p className="cifra mt-2 text-[46px]">{reloj}</p>
        </div>
        <button onClick={terminar} className={`flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold ${series.length ? 'bg-oro text-fondo shadow-[0_10px_30px_-12px_rgba(var(--oro-rgb),.6)]' : 'border border-borde text-suave'}`}>
          <Flag size={16} /> {series.length ? 'Terminar' : 'Salir'}
        </button>
      </div>

      <div className="mb-5 grid grid-cols-3 gap-2 animar-entrada">
        {[[Layers, 'Series', series.length], [Weight, 'Volumen', `${volumen(series).toLocaleString('es-ES')} kg`], [Trophy, 'Récords', records]].map(([I, t, v]) => (
          <div key={t} className="card px-3 py-3">
            <p className="flex items-center gap-1.5 text-[11px] text-suave"><I size={13} className={t === 'Récords' && records ? 'text-oro' : 'text-tenue'} />{t}</p>
            <p className={`cifra mt-1.5 text-[20px] ${t === 'Récords' && records ? 'texto-oro' : ''}`}>{v}</p>
          </div>
        ))}
      </div>

      {error && <p className="mb-3 rounded-xl border border-baja/40 bg-baja/10 p-3 text-sm text-baja" onClick={() => setError(null)}>{error}</p>}

      {enEntreno.length === 0 && (
        <div className="card mb-4 px-6 py-10 text-center animar-entrada">
          <span className="icono-chip mx-auto h-14 w-14 text-oro"><Dumbbell size={26} /></span>
          <p className="mt-4 font-titulo text-xl font-semibold">¿Qué toca hoy?</p>
          <p className="mx-auto mt-1.5 max-w-[16rem] text-sm text-suave">Añade tu primer ejercicio. Los pesos de tu última sesión aparecerán ya puestos.</p>
        </div>
      )}

      <div className="space-y-4">
        {enEntreno.map((ej, i) => (
          <TarjetaEjercicio key={ej.id} numero={i + 1} ejercicio={ej} pesoCorporal={pesoCorporal}
            series={series.filter((s) => s.ejercicio_id === ej.id)} onAnadir={anadir} onBorrar={borrar} />
        ))}
      </div>

      <Boton variante="borde" tam="lg" className="mt-4 border-dashed !border-oro/30 text-oro" onClick={() => setSelector(true)}>
        <Plus size={20} /> Añadir ejercicio
      </Boton>

      {descanso && <Descanso fin={descanso} onCambiar={cambiarDescanso} onCerrar={() => setDescanso(null)} />}

      {selector && (
        <SelectorEjercicio ejercicios={catalogo} recientes={recientes} userId={usuario.id} admin={admin}
          onElegir={elegir} onCerrar={() => setSelector(false)} onCambioLista={cambioLista} />
      )}
    </>
  )
}

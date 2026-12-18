import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { ArrowLeft, Trophy, Pencil } from 'lucide-react'
import Cargando from '../../components/Cargando.jsx'
import Boton from '../../components/Boton.jsx'
import Hoja from '../../components/Hoja.jsx'
import Stepper from '../../components/Stepper.jsx'
import { volumen, cargaTotal, pasoPeso } from '../../lib/calculos/entreno.js'
import * as api from './api.js'
import { guardarActivo } from './activo.js'
import { formatoFecha } from './Historial.jsx'
import VideosRecords from './VideosRecords.jsx'
import { useAuth } from '../auth/AuthProvider.jsx'

// Detalle de un entreno: ver, editar y borrar series o el entreno completo
export default function DetalleEntreno() {
  const { id } = useParams()
  const navegar = useNavigate()
  const { usuario } = useAuth()
  const [entreno, setEntreno] = useState(null)
  const [editando, setEditando] = useState(null)
  const [error, setError] = useState(null)

  const cargar = () => api.leerEntreno(id).then(setEntreno).catch((e) => setError(e.message))
  useEffect(() => { cargar() }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function cambiarFecha(fecha) {
    if (!fecha) return
    try { await api.actualizarEntreno(id, { fecha }); cargar() } catch (e) { setError(e.message) }
  }

  async function borrarTodo() {
    if (!window.confirm('¿Borrar este entreno completo? No se puede deshacer.')) return
    await api.borrarEntreno(id)
    navegar('/entrenos', { replace: true })
  }

  function continuar() {
    guardarActivo({ id, ejercicioIds: [...new Set(entreno.series.map((s) => s.ejercicio_id))], inicio: new Date(entreno.creado_en).getTime() })
    navegar('/entreno')
  }

  if (error) return <p className="text-sm text-baja">{error}</p>
  if (!entreno) return <Cargando />

  const grupos = []
  for (const s of entreno.series) {
    let g = grupos.find((x) => x.ejercicio.id === s.ejercicio_id)
    if (!g) grupos.push((g = { ejercicio: s.ejercicios, series: [] }))
    g.series.push(s)
  }
  const hoy = new Date().toISOString().slice(0, 10)

  return (
    <>
      <Link to="/entrenos" className="mb-4 inline-flex items-center gap-2 text-sm text-suave"><span className="icono-chip h-9 w-9"><ArrowLeft size={17} /></span> Historial</Link>
      <p className="eyebrow mb-1.5 text-oro/80">Entreno</p>
      <h1 className="font-titulo text-[30px] font-bold capitalize leading-tight">{formatoFecha(entreno.fecha)}</h1>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <Dato t="Series" v={entreno.series.length} />
        <Dato t="Volumen" v={`${volumen(entreno.series).toLocaleString('es-ES')} kg`} />
        <Dato t="Duración" v={entreno.duracion_min ? `${entreno.duracion_min} min` : '—'} />
      </div>
      {entreno.kcal_estimadas > 0 && (
        <p className="mt-2 text-xs text-suave">≈ {entreno.kcal_estimadas} kcal quemadas (estimación según duración y peso)</p>
      )}

      <div className="mt-5 space-y-3">
        {grupos.map(({ ejercicio, series }) => (
          <section key={ejercicio.id} className="card p-4">
            <h3 className="font-titulo text-[17px] font-semibold">{ejercicio.nombre}</h3>
            <ol className="mt-3 space-y-1.5">
              {series.map((s, i) => (
                <li key={s.id}>
                  <button onClick={() => setEditando({ ...s, ejercicio })}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm ${s.es_record ? 'border border-oro/30 bg-oro/10' : 'bg-capa'}`}>
                    <span className="cifra w-5 text-sm text-tenue">{i + 1}</span>
                    <span className="flex-1 font-semibold tabular-nums">{ejercicio.usa_peso_corporal ? `+${Number(s.peso_kg)} kg` : `${Number(s.peso_kg)} kg`} × {s.repeticiones}</span>
                    {s.es_record && <Trophy size={14} className="text-oro" />}
                    {s.marcada_revision && <span className="text-[10px] text-oro">en revisión</span>}
                    <Pencil size={13} className="text-tenue" />
                  </button>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>

      <VideosRecords series={entreno.series} userId={usuario.id} nombres={Object.fromEntries(grupos.map((g) => [g.ejercicio.id, g.ejercicio.nombre]))} />

      <label className="mt-6 block">
        <span className="mb-1 block text-xs text-suave">Fecha del entreno</span>
        <input type="date" max={hoy} value={entreno.fecha} onChange={(e) => cambiarFecha(e.target.value)}
          className="h-12 w-full min-w-0 rounded-xl border border-borde bg-capa px-4 text-base text-texto outline-none focus:border-oro/70 focus:ring-4 focus:ring-oro/10" />
      </label>
      <div className="mt-4 space-y-2">
        <Boton variante="borde" onClick={continuar}>Añadir más series</Boton>
        <Boton variante="borde" className="text-baja" onClick={borrarTodo}>Borrar entreno</Boton>
      </div>

      {editando && (
        <EditarSerie serie={editando} onCerrar={() => setEditando(null)}
          onHecho={() => { setEditando(null); cargar() }} />
      )}
    </>
  )
}

function EditarSerie({ serie, onCerrar, onHecho }) {
  const [peso, setPeso] = useState(Number(serie.peso_kg))
  const [reps, setReps] = useState(Number(serie.repeticiones))
  const [error, setError] = useState(null)
  const guardar = async () => {
    try { await api.editarSerie(serie.id, { peso_kg: Number(peso), repeticiones: Number(reps) }); onHecho() } catch (e) { setError(e.message) }
  }
  const borrar = async () => { try { await api.borrarSerie(serie.id); onHecho() } catch (e) { setError(e.message) } }
  const rm = Math.round(cargaTotal({ peso_kg: peso, peso_corporal_kg: serie.peso_corporal_kg }) * (1 + reps / 30) * 10) / 10
  return (
    <Hoja titulo={serie.ejercicio.nombre} onCerrar={onCerrar}>
      <div className="space-y-3 pb-2">
        <Stepper valor={peso} onCambio={setPeso} paso={pasoPeso(serie.ejercicio.tipo)} max={500} unidad={serie.ejercicio.usa_peso_corporal ? '+kg' : 'kg'} decimales />
        <Stepper valor={reps} onCambio={setReps} min={1} max={100} unidad="repeticiones" />
        <p className="text-center text-sm text-suave">Máximo estimado: <b className="cifra texto-oro text-lg">{rm} kg</b></p>
        {error && <p className="text-sm text-baja">{error}</p>}
        <Boton onClick={guardar}>Guardar cambios</Boton>
        <Boton variante="borde" className="text-baja" onClick={borrar}>Borrar serie</Boton>
      </div>
    </Hoja>
  )
}

function Dato({ t, v }) {
  return (
    <div className="card p-3">
      <p className="eyebrow text-[10px]">{t}</p>
      <p className="cifra mt-1.5 text-lg">{v}</p>
    </div>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MapPin, Lock, CheckCircle2, ChevronRight, KeyRound, Plus, ChevronUp, ChevronDown, Users } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider.jsx'
import { REGLAS } from '../../config/features.js'
import Tarjeta from '../../components/Tarjeta.jsx'
import TituloSeccion from '../../components/TituloSeccion.jsx'
import Boton from '../../components/Boton.jsx'
import Campo from '../../components/Campo.jsx'
import Hoja from '../../components/Hoja.jsx'
import Cargando from '../../components/Cargando.jsx'
import { soyAdmin } from '../entreno/api.js'
import { semanaActual, semanaPasada, fechaBonita } from '../ligas/fechas.js'
import SelectorProvincia from './SelectorProvincia.jsx'
import LogoGimnasio from './LogoGimnasio.jsx'
import * as api from './api.js'

// Liga de gimnasios: provincia, mi gimnasio y clasificación (40 % fuerza · 30 % progreso · 30 % participación)
export default function Gimnasios() {
  const { usuario } = useAuth()
  const navegar = useNavigate()
  const [provincias, setProvincias] = useState([])
  const [elegida, setElegida] = useState(null)
  const [yo, setYo] = useState(null)
  const [admin, setAdmin] = useState(false)
  const [lista, setLista] = useState(null)
  const [miGym, setMiGym] = useState(null)
  const [hoja, setHoja] = useState(null) // 'unirse' | 'salir' | 'nuevo'
  const [error, setError] = useState(null)

  // Datos iniciales (y unión pendiente por enlace o QR)
  useEffect(() => {
    (async () => {
      try {
        const pendiente = localStorage.getItem(api.PENDIENTE_GIM)
        if (pendiente) {
          localStorage.removeItem(api.PENDIENTE_GIM)
          try { const id = await api.unirse(pendiente); return navegar(`/gimnasios/${id}?bienvenida=1`, { replace: true }) }
          catch (e) { setError(e.message) }
        }
        const [p, perfil, a] = await Promise.all([api.provincias(), api.miPerfilGimnasio(usuario.id), soyAdmin(usuario.id)])
        setProvincias(p); setYo(perfil); setAdmin(a)
        setElegida(perfil.provincia_id ?? 41)
        if (perfil.gimnasio_id) api.gimnasio(perfil.gimnasio_id).then(setMiGym).catch(() => {})
      } catch (e) { setError(e.message) }
    })()
  }, [usuario.id, navegar])

  const cargarLista = useCallback(async (prov) => {
    const gyms = await api.gimnasiosDe(prov)
    const punt = gyms.length ? await api.puntuaciones(gyms.map((g) => g.id)) : []
    const sem = semanaActual(), ant = semanaPasada()
    const filas = gyms.map((g) => ({ ...g, p: punt.find((x) => x.gimnasio_id === g.id && x.semana_inicio === sem), ant: punt.find((x) => x.gimnasio_id === g.id && x.semana_inicio === ant) }))
    filas.sort((a, b) => ((b.p?.oficial ?? false) - (a.p?.oficial ?? false)) || ((a.p?.posicion ?? 99) - (b.p?.posicion ?? 99)) || ((b.p?.total ?? -1) - (a.p?.total ?? -1)) || a.nombre.localeCompare(b.nombre))
    setLista(filas)
  }, [])

  // Al cambiar de provincia: muestra lo guardado y pide al servidor que lo actualice
  useEffect(() => {
    if (!elegida) return
    let vivo = true
    setLista(null)
    cargarLista(elegida).then(() => api.recalcularProvincia(elegida)).then(() => vivo && cargarLista(elegida)).catch((e) => setError(e.message))
    return () => { vivo = false }
  }, [elegida, cargarLista])

  if (!yo && !error) return <Cargando />
  const provincia = provincias.find((p) => p.id === elegida)
  const activa = provincia?.estado === 'activa'
  const meta = REGLAS.gimnasiosParaActivarProvincia
  const apuntados = Number(provincia?.gimnasios ?? 0)
  const puedeCambiar = !yo?.gimnasio_desde || Date.now() - new Date(yo.gimnasio_desde).getTime() > REGLAS.diasEsperaCambioGimnasio * 864e5
  const fechaCambio = yo?.gimnasio_desde ? new Date(new Date(yo.gimnasio_desde).getTime() + REGLAS.diasEsperaCambioGimnasio * 864e5).toISOString().slice(0, 10) : null

  return (
    <>
      <TituloSeccion titulo="Gimnasios" subtitulo="La liga de gimnasios de tu provincia." />
      {error && <p className="mb-3 rounded-xl border border-baja/40 p-3 text-sm text-baja">{error}</p>}

      {/* Mi gimnasio */}
      {miGym ? (
        <Link to={`/gimnasios/${miGym.id}`} className="mb-4 flex items-center gap-3 rounded-2xl border border-oro/40 bg-gradient-to-br from-tarjeta to-[#1a1712] p-4 animar-entrada">
          <LogoGimnasio g={miGym} />
          <span className="min-w-0 flex-1"><span className="block text-[11px] uppercase tracking-widest text-oro">Tu gimnasio</span>
            <span className="block truncate font-semibold">{miGym.nombre}</span></span>
          <ChevronRight size={18} className="text-suave" />
        </Link>
      ) : (
        <div className="mb-4 rounded-2xl border border-dashed border-oro/40 p-4 animar-entrada">
          <p className="font-semibold">¿Entrenas en un gimnasio?</p>
          <p className="mt-1 text-sm text-suave">Únete con el código o el QR de recepción y suma puntos para tu gimnasio.</p>
          <Boton className="mt-3" onClick={() => setHoja('unirse')}><KeyRound size={16} /> Tengo un código</Boton>
        </div>
      )}

      <SelectorProvincia provincias={provincias} valor={elegida ?? 41} onCambio={setElegida} />

      {provincia && (
        <Tarjeta className="mt-4" key={provincia.id}>
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 font-titulo text-xl font-semibold"><MapPin size={18} className="text-oro" /> {provincia.nombre}</p>
            <span className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${activa ? 'bg-progreso/15 text-progreso' : 'bg-oro/15 text-oro'}`}>
              {activa ? <CheckCircle2 size={14} /> : <Lock size={14} />}{activa ? 'Activa' : 'En desbloqueo'}
            </span>
          </div>
          {activa ? (
            <p className="mt-3 text-sm text-suave">{apuntados} gimnasios compiten. Puntos = <b className="text-texto">40 %</b> fuerza del top 10 + <b className="text-texto">30 %</b> progreso + <b className="text-texto">30 %</b> participación. Semana del {fechaBonita(semanaActual())}.</p>
          ) : (
            <>
              <p className="mt-4 text-sm text-suave"><span className="font-titulo text-2xl font-bold text-texto">{apuntados}</span> de {meta} gimnasios apuntados</p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-borde"><div className="h-full rounded-full bg-oro transition-all duration-700" style={{ width: `${Math.min(100, (apuntados / meta) * 100)}%` }} /></div>
              <p className="mt-3 text-xs text-suave">La liga se activa al llegar a {meta} gimnasios. ¡Pide a tu gimnasio que se apunte!</p>
            </>
          )}
        </Tarjeta>
      )}

      <div className="mt-6 mb-3 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-suave">{activa ? 'Clasificación' : 'Gimnasios apuntados'}</h2>
        {admin && <button onClick={() => setHoja('nuevo')} className="flex items-center gap-1 text-xs font-semibold text-oro"><Plus size={14} /> Dar de alta</button>}
      </div>
      {!lista ? <Cargando /> : lista.length === 0 ? (
        <p className="text-sm text-suave">Todavía no hay gimnasios en esta provincia.</p>
      ) : (
        <ol className="space-y-2">
          {lista.map((g, i) => {
            const oficial = g.p?.oficial
            const mov = activa && oficial && g.ant?.posicion && g.p?.posicion ? g.ant.posicion - g.p.posicion : 0
            return (
              <li key={g.id} style={{ animationDelay: `${i * 50}ms` }} className="animar-entrada">
                <Link to={`/gimnasios/${g.id}`} className={`flex items-center gap-3 rounded-2xl border p-3 active:scale-[.99] ${g.id === yo?.gimnasio_id ? 'border-oro/50 bg-oro/5' : 'border-borde bg-tarjeta'}`}>
                  {activa && <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full font-titulo text-sm font-bold ${oficial ? (['bg-oro text-fondo', 'bg-plata text-fondo', 'bg-bronce text-fondo'][g.p.posicion - 1] ?? 'bg-borde text-texto') : 'border border-dashed border-borde text-suave'}`}>{oficial ? g.p.posicion : '–'}</span>}
                  <LogoGimnasio g={g} tam="h-10 w-10" texto="text-base" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{g.nombre}</span>
                    <span className="flex items-center gap-2 text-[11px] text-suave">
                      <span className="flex items-center gap-0.5"><Users size={11} /> {g.p?.usuarios_activos ?? 0} activos</span>
                      {activa && !oficial && <span className="rounded bg-borde px-1.5 py-px text-[10px] uppercase tracking-wide">Provisional</span>}
                      {mov !== 0 && <span className={`flex items-center ${mov > 0 ? 'text-progreso' : 'text-baja'}`}>{mov > 0 ? <ChevronUp size={11} /> : <ChevronDown size={11} />}{Math.abs(mov)}</span>}
                    </span>
                  </span>
                  {activa && <span className="text-right"><span className="block font-titulo text-xl font-bold">{g.p ? Math.round(g.p.total) : '–'}</span><span className="text-[10px] text-suave">pts</span></span>}
                  <ChevronRight size={16} className="text-suave" />
                </Link>
              </li>
            )
          })}
        </ol>
      )}
      {activa && <p className="mt-3 text-center text-[11px] text-suave">"Provisional" = menos de {10} usuarios activos esta semana. Aún no entra en la clasificación oficial.</p>}

      {hoja === 'unirse' && <UnirseHoja onCerrar={() => setHoja(null)} onHecho={(id) => navegar(`/gimnasios/${id}?bienvenida=1`)} puedeCambiar={puedeCambiar} fechaCambio={fechaCambio} />}
      {hoja === 'nuevo' && <NuevoGimnasio provincias={provincias} provincia={elegida} onCerrar={() => setHoja(null)} onHecho={(g) => navegar(`/gimnasios/${g.id}/admin`)} />}
    </>
  )
}

export function UnirseHoja({ onCerrar, onHecho, puedeCambiar = true, fechaCambio }) {
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  async function enviar(e) {
    e.preventDefault(); setEnviando(true); setError(null)
    try { onHecho(await api.unirse(codigo)) } catch (err) { setError(err.message.includes('30 días') ? 'Solo puedes cambiar de gimnasio cada 30 días.' : err.message) }
    setEnviando(false)
  }
  return (
    <Hoja titulo="Unirme a mi gimnasio" onCerrar={onCerrar}>
      <form onSubmit={enviar} className="space-y-4 pb-2">
        <p className="text-sm text-suave">Escribe el código de 6 caracteres que te dan en recepción, o escanea su QR con la cámara del móvil.</p>
        {!puedeCambiar && <p className="rounded-xl border border-oro/40 p-3 text-xs text-oro">Solo se puede estar en un gimnasio, y para cambiar hay que esperar 30 días. Podrás cambiar a partir del {fechaBonita(fechaCambio)}.</p>}
        <Campo etiqueta="Código del gimnasio" value={codigo} maxLength={6} autoFocus placeholder="K7P2QX" onChange={(e) => setCodigo(e.target.value.toUpperCase())} />
        {error && <p className="text-sm text-baja">{error}</p>}
        <Boton type="submit" disabled={enviando || codigo.length < 6}>{enviando ? 'Un momento…' : 'Unirme'}</Boton>
        <p className="text-center text-[11px] text-suave">Solo puedes estar en 1 gimnasio. Para cambiar, espera 30 días.</p>
      </form>
    </Hoja>
  )
}

function NuevoGimnasio({ provincias, provincia, onCerrar, onHecho }) {
  const [f, setF] = useState({ nombre: '', direccion: '', provincia_id: provincia ?? 41 })
  const [error, setError] = useState(null)
  async function enviar(e) {
    e.preventDefault()
    if (f.nombre.trim().length < 3) return setError('Escribe el nombre del gimnasio.')
    try { onHecho(await api.crearGimnasio({ nombre: f.nombre.trim(), direccion: f.direccion.trim() || null, provincia_id: Number(f.provincia_id) })) } catch (err) { setError(err.message) }
  }
  return (
    <Hoja titulo="Dar de alta un gimnasio" onCerrar={onCerrar}>
      <form onSubmit={enviar} className="space-y-3 pb-2">
        <Campo etiqueta="Nombre" value={f.nombre} maxLength={60} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="Gimnasio Ejemplo Triana" />
        <Campo etiqueta="Dirección (opcional)" value={f.direccion} maxLength={120} onChange={(e) => setF({ ...f, direccion: e.target.value })} />
        <label className="block"><span className="mb-1 block text-xs font-medium text-suave">Provincia</span>
          <select value={f.provincia_id} onChange={(e) => setF({ ...f, provincia_id: e.target.value })} className="w-full rounded-xl border border-borde bg-fondo px-4 py-3 text-sm outline-none focus:border-oro">
            {provincias.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select></label>
        {error && <p className="text-sm text-baja">{error}</p>}
        <Boton type="submit">Crear gimnasio y ver su código</Boton>
      </form>
    </Hoja>
  )
}

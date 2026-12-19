import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft, Share2, Copy, MoreVertical, LogOut, Trash2, Sparkles, Check, Crown } from 'lucide-react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import Cargando from '../../components/Cargando.jsx'
import Hoja from '../../components/Hoja.jsx'
import Boton from '../../components/Boton.jsx'
import Pestanas from '../../components/Pestanas.jsx'
import { usePlan } from '../../lib/plan.jsx'
import Ranking from './Ranking.jsx'
import Feed from './Feed.jsx'
import Temporadas from './Temporadas.jsx'
import Reportes from './Reportes.jsx'
import { hoyMadrid, semanaActual, semanaPasada, fechaBonita } from './fechas.js'
import * as api from './api.js'

// Página de una liga: ranking en vivo, feed, temporadas y (para el creador) reportes
export default function Liga() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { usuario } = useAuth()
  const navegar = useNavigate()
  const [datos, setDatos] = useState(null)
  const [puntos, setPuntos] = useState([])
  const [items, setItems] = useState([])
  const [pestana, setPestana] = useState('ranking')
  const [hoja, setHoja] = useState(params.get('nueva') ? 'invitar' : null) // invitar | menu | comodin
  const [comodin, setComodin] = useState(undefined)
  const [copiado, setCopiado] = useState(false)
  const [error, setError] = useState(null)
  const plan = usePlan()

  const semana = semanaActual(), anterior = semanaPasada()

  const cargarPuntos = useCallback(async (d = datos) => {
    if (!d) return
    const desde = d.temporada && d.temporada.inicio < anterior ? d.temporada.inicio : anterior
    setPuntos(await api.puntuaciones(d.miembros.map((m) => m.user_id), desde))
  }, [datos, anterior])
  const cargarFeed = useCallback(() => api.feed(id).then(setItems).catch(() => {}), [id])

  // Carga inicial + pide al servidor que recalcule los puntos de todos
  useEffect(() => {
    let vivo = true
    ;(async () => {
      try {
        const d = await api.cargarLiga(id)
        if (!vivo) return
        setDatos(d)
        await Promise.all([cargarPuntos(d), cargarFeed()])
        if (d.temporada) api.miComodin(d.temporada.id, usuario.id).then((c) => vivo && setComodin(c)).catch(() => setComodin(null))
        await api.recalcularPuntos()
        if (vivo) await cargarPuntos(d)
      } catch (e) { if (vivo) setError(e.message) }
    })()
    return () => { vivo = false }
  }, [id, usuario.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Tiempo real: si alguien publica, reacciona o cambian los puntos, se actualiza solo
  useEffect(() => {
    if (!datos) return
    const canal = supabase.channel(`liga-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'feed_liga', filter: `liga_id=eq.${id}` }, cargarFeed)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reacciones' }, cargarFeed)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'puntuaciones_semanales' }, () => cargarPuntos())
      .subscribe()
    return () => { supabase.removeChannel(canal) }
  }, [datos, id, cargarFeed, cargarPuntos])

  const alias = useMemo(() => Object.fromEntries((datos?.miembros ?? []).map((m) => [m.user_id, m.alias])), [datos])

  if (error) return <div className="p-4"><p className="rounded-xl border border-baja/40 p-3 text-sm text-baja">{error}</p><Link to="/ligas" className="mt-4 block text-sm text-ligas">← Volver a mis ligas</Link></div>
  if (!datos) return <Cargando />

  const { liga, miembros, temporada, temporadas } = datos
  const soyCreador = liga.creador_id === usuario.id
  const enlace = `${window.location.origin}/unirse/${liga.codigo}`
  const semanaN = temporada ? Math.min(4, Math.floor((new Date(`${semana}T12:00:00`) - new Date(`${temporada.inicio}T12:00:00`)) / (7 * 864e5)) + 1) : 1

  async function compartir() {
    const texto = `Únete a mi liga "${liga.nombre}" en CASTA. Aquí cualquiera puede ganar a sus amigos 💪`
    if (navigator.share) { try { await navigator.share({ title: 'CASTA', text: texto, url: enlace }); return } catch { /* cancelado */ } }
    await copiar(`${texto} ${enlace}`)
  }
  async function copiar(t) {
    try { await navigator.clipboard.writeText(t); setCopiado(true); setTimeout(() => setCopiado(false), 2000) } catch { /* sin permiso */ }
  }
  async function usarComodin() {
    try { await api.usarComodin(temporada.id, usuario.id, hoyMadrid()); setComodin({ fecha: hoyMadrid() }); setHoja(null); await api.recalcularPuntos(); cargarPuntos() }
    catch (e) { setError(e.message) }
  }
  async function ampliar() {
    try { const max = await api.ampliarLiga(liga.id); setDatos({ ...datos, liga: { ...liga, max_miembros: max } }); setHoja(null) }
    catch (e) { setHoja(null); setError(e.message) }
  }
  async function salir() {
    try { if (soyCreador) await api.borrarLiga(liga.id); else await api.salirDeLiga(liga.id, usuario.id); navegar('/ligas', { replace: true }) }
    catch (e) { setError(e.message) }
  }

  const PESTANAS = [['ranking', 'Ranking'], ['feed', 'Feed'], ['temporadas', 'Medallas'], ...(soyCreador ? [['reportes', 'Reportes']] : [])]

  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <Link to="/ligas" aria-label="Volver" className="icono-chip h-10 w-10 text-suave"><ChevronLeft size={20} /></Link>
        <div className="flex gap-2">
          <button onClick={() => (navigator.share ? compartir() : setHoja('invitar'))} className="flex h-10 items-center gap-2 rounded-[14px] bg-ligas/15 px-3.5 text-sm font-semibold text-ligas active:scale-95"><Share2 size={16} /> Invitar amigos</button>
          <button onClick={() => setHoja('menu')} aria-label="Más opciones" className="icono-chip h-10 w-10 text-suave"><MoreVertical size={18} /></button>
        </div>
      </div>
      <div className="mb-5 animar-entrada">
        <p className="eyebrow mb-1.5 text-ligas">{temporada ? `Temporada ${temporada.numero} · semana ${semanaN} de 4` : 'Liga'}</p>
        <h1 className="truncate font-titulo text-[30px] font-bold leading-tight">{liga.nombre}</h1>
        <div className="mt-2.5 flex items-center gap-3">
          <div className="flex -space-x-2">
            {miembros.slice(0, 6).map((m) => (
              <span key={m.user_id} className={`grid h-7 w-7 place-items-center rounded-full border-2 border-fondo text-[11px] font-bold ${m.user_id === usuario.id ? 'bg-oro text-fondo' : 'bg-elevada text-texto'}`}>{m.alias[0]?.toUpperCase()}</span>
            ))}
          </div>
          <span className="text-xs text-suave">{miembros.length}/{liga.max_miembros} miembros</span>
          {temporada && <div className="flex flex-1 justify-end gap-1">{[1, 2, 3, 4].map((n) => <span key={n} className={`h-1.5 w-5 rounded-full ${n <= semanaN ? 'bg-ligas' : 'bg-white/10'}`} />)}</div>}
        </div>
      </div>

      {params.get('bienvenida') && (
        <p className="mb-4 rounded-2xl border border-progreso/40 bg-progreso/5 p-4 text-sm animar-entrada">
          <b className="text-progreso">¡Ya estás dentro de {liga.nombre}!</b>
          <span className="block text-suave">Cada entreno de esta semana suma puntos. Gana quien más mejora, no quien más levanta.</span>
        </p>
      )}

      {miembros.length < 2 && (
        <button onClick={() => setHoja('invitar')} className="mb-4 w-full rounded-2xl border border-dashed border-ligas/50 bg-ligas/5 p-4 text-left text-sm animar-entrada">
          <b className="text-ligas">Invita al menos a 1 amigo</b><span className="block text-suave">Comparte el código <b className="text-texto">{liga.codigo}</b> para empezar a competir.</span>
        </button>
      )}

      <Pestanas className="mb-5" color="ligas" valor={pestana} onCambio={setPestana} opciones={PESTANAS.map(([valor, texto]) => ({ valor, texto }))} />

      {pestana === 'ranking' && temporada && <>
        <Ranking miembros={miembros} puntos={puntos} semana={semana} semanaAnterior={anterior} temporada={temporada} yo={usuario.id} />
        {comodin !== undefined && (
          <button onClick={() => !comodin && setHoja('comodin')} disabled={!!comodin}
            className="card mt-4 flex w-full items-center gap-3 p-4 text-left text-sm disabled:opacity-60">
            <span className="icono-chip h-10 w-10 shrink-0 text-oro"><Sparkles size={18} /></span>
            <span className="flex-1">{comodin ? `Comodín usado el ${fechaBonita(comodin.fecha)}` : 'Tienes 1 día comodín esta temporada'}
              <span className="block text-xs text-suave">{comodin ? 'Volverás a tener uno la próxima temporada.' : 'Cuenta como entreno un día que no puedas ir (enfermo, viaje…).'}</span></span>
          </button>
        )}
      </>}
      {pestana === 'feed' && <Feed items={items} alias={alias} yo={usuario.id} ligaId={liga.id} onCambio={cargarFeed} />}
      {pestana === 'temporadas' && <Temporadas temporadas={temporadas} alias={alias} />}
      {pestana === 'reportes' && soyCreador && <Reportes ligaId={liga.id} onCambio={() => cargarPuntos()} />}

      {hoja === 'invitar' && (
        <Hoja titulo={params.get('nueva') ? '¡Liga creada! Invita a tus amigos' : 'Invitar amigos'} onCerrar={() => setHoja(null)}>
          <div className="space-y-4 pb-2 text-center">
            <p className="text-sm text-suave">Pásales este código o el enlace. Máximo {liga.max_miembros} personas.</p>
            <button onClick={() => copiar(liga.codigo)} className="card-oro mx-auto block px-6 py-4 font-titulo text-4xl font-bold tracking-[.3em] text-oro">{liga.codigo}</button>
            <p className="break-all text-xs text-suave">{enlace}</p>
            <Boton onClick={compartir}><Share2 size={16} /> Compartir enlace</Boton>
            <Boton variante="borde" onClick={() => copiar(enlace)}>{copiado ? <><Check size={16} /> Copiado</> : <><Copy size={16} /> Copiar enlace</>}</Boton>
          </div>
        </Hoja>
      )}
      {hoja === 'comodin' && (
        <Hoja titulo="Usar día comodín" onCerrar={() => setHoja(null)}>
          <div className="space-y-4 pb-2">
            <p className="text-sm text-suave">Hoy ({fechaBonita(hoyMadrid())}) contará como si hubieras entrenado para tu constancia. Solo tienes <b className="text-texto">1 por temporada</b>, así que guárdalo para cuando lo necesites de verdad.</p>
            <Boton onClick={usarComodin}><Sparkles size={16} /> Usar mi comodín hoy</Boton>
          </div>
        </Hoja>
      )}
      {hoja === 'menu' && (
        <Hoja titulo="Opciones de la liga" onCerrar={() => setHoja(null)}>
          <div className="space-y-3 pb-2">
            {soyCreador && plan.verPremium && liga.max_miembros < plan.ajustes.miembros_liga_premium && (
              plan.puede('liga_grande')
                ? <Boton onClick={ampliar}><Crown size={16} /> Ampliar a {plan.ajustes.miembros_liga_premium} miembros</Boton>
                : <Link to="/premium" className="card-oro flex items-center gap-3 p-4 text-sm"><Crown size={18} className="text-oro" /><span className="flex-1">Amplía la liga hasta {plan.ajustes.miembros_liga_premium} miembros con Premium</span></Link>
            )}
            <p className="text-sm text-suave">{soyCreador ? 'Si borras la liga, desaparece para todos (ranking, feed y medallas).' : 'Si sales, dejarás de aparecer en el ranking. Puedes volver con el código.'}</p>
            <button onClick={salir} className="flex w-full items-center justify-center gap-2 rounded-xl border border-baja/50 py-3 text-sm font-semibold text-baja">
              {soyCreador ? <><Trash2 size={16} /> Borrar la liga para todos</> : <><LogOut size={16} /> Salir de la liga</>}
            </button>
          </div>
        </Hoja>
      )}
    </>
  )
}

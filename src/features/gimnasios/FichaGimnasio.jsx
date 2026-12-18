import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft, MapPin, Settings, BadgeCheck, Dumbbell, TrendingUp, Flame, LogOut, KeyRound, PartyPopper } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider.jsx'
import { REGLAS } from '../../config/features.js'
import Cargando from '../../components/Cargando.jsx'
import Hoja from '../../components/Hoja.jsx'
import Boton from '../../components/Boton.jsx'
import Pestanas from '../../components/Pestanas.jsx'
import GraficaLinea from '../../components/graficas/GraficaLinea.jsx'
import { semanaActual, fechaBonita } from '../ligas/fechas.js'
import LogoGimnasio from './LogoGimnasio.jsx'
import { UnirseHoja } from './Gimnasios.jsx'
import * as api from './api.js'
import { LigaInterna } from './Pro.jsx'
import { estiloMarca } from '../../lib/ui/marca.js'

const TOPS = [
  ['fuerza', 'Fuerza', Dumbbell, 'Fuerza relativa (tipo DOTS): compara a personas de distinto peso y sexo.'],
  ['progreso', 'Progreso', TrendingUp, 'Puntos de progreso de esta semana frente a su propia línea base.'],
  ['constancia', 'Constancia', Flame, 'Puntos de constancia: días entrenados frente a su objetivo y racha.'],
]
const COMPONENTES = [['fuerza', 'Fuerza top 10', '40 %'], ['progreso', 'Progreso medio', '30 %'], ['participacion', 'Participación', '30 %']]

// Ficha de un gimnasio: posición, estadísticas, evolución y sus tres top 10
export default function FichaGimnasio() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { usuario } = useAuth()
  const [g, setG] = useState(null)
  const [hist, setHist] = useState([])
  const [totalProv, setTotalProv] = useState(0)
  const [tops, setTops] = useState([])
  const [tipo, setTipo] = useState('fuerza')
  const [yo, setYo] = useState(null)
  const [admin, setAdmin] = useState(false)
  const [pro, setPro] = useState(false)
  const [hoja, setHoja] = useState(params.get('bienvenida') ? 'bienvenida' : null)
  const [error, setError] = useState(null)

  useEffect(() => {
    (async () => {
      try {
        const [gym, perfil, adm, esPro] = await Promise.all([api.gimnasio(id), api.miPerfilGimnasio(usuario.id), api.administro(id), api.esPro(id).catch(() => false)])
        setG(gym); setYo(perfil); setAdmin(adm); setPro(esPro)
        const h = await api.puntuaciones([id])
        setHist(h)
        const semana = h[0]?.semana_inicio ?? semanaActual()
        const [t, deProv] = await Promise.all([api.tops(id, semana), api.gimnasiosDe(gym.provincia_id)])
        setTops(t)
        const punt = await api.puntuaciones(deProv.map((x) => x.id))
        setTotalProv(punt.filter((x) => x.semana_inicio === semana && x.oficial).length)
      } catch (e) { setError(e.message) }
    })()
  }, [id, usuario.id])

  if (error) return <p className="rounded-2xl border border-baja/40 bg-baja/5 p-3 text-sm text-baja">{error}</p>
  if (!g) return <Cargando />

  const p = hist[0]
  const esMio = yo?.gimnasio_id === id
  const lista = tops.filter((t) => t.tipo === tipo)
  const evol = [...hist].reverse().map((x) => ({ fecha: x.semana_inicio, valor: Number(x.total) }))
  const desde = yo?.gimnasio_desde ? new Date(yo.gimnasio_desde).getTime() : 0
  const puedeCambiar = !desde || Date.now() - desde > REGLAS.diasEsperaCambioGimnasio * 864e5
  const fechaCambio = desde ? new Date(desde + REGLAS.diasEsperaCambioGimnasio * 864e5).toISOString().slice(0, 10) : null

  async function salir() {
    try { await api.salir(usuario.id); setYo({ ...yo, gimnasio_id: null }); setHoja(null) } catch (e) { setError(e.message); setHoja(null) }
  }

  return (
    <div style={pro ? estiloMarca(g.color_marca) : undefined}>
      <div className="mb-4 flex items-center gap-2">
        <Link to="/gimnasios" aria-label="Volver" className="icono-chip h-10 w-10 text-suave"><ChevronLeft size={20} /></Link>
        <span className="flex-1" />
        {admin && <Link to={`/gimnasios/${id}/admin`} className="pildora border border-oro/30 bg-oro/10 px-3 py-2 text-xs text-oro"><Settings size={14} /> Panel del gimnasio</Link>}
      </div>

      {/* Cabecera */}
      <section className="card-oro relative animar-entrada overflow-hidden p-5">
        <div className="flex items-center gap-4">
          <LogoGimnasio g={g} tam="h-16 w-16" texto="text-2xl" />
          <div className="min-w-0 flex-1">
            <h1 className="font-titulo text-[22px] font-bold leading-tight">{g.nombre}</h1>
            <p className="mt-1 flex items-center gap-1 text-xs text-suave"><MapPin size={12} /> {g.direccion ? `${g.direccion} · ` : ''}{g.provincias?.nombre}</p>
            {pro && g.lema && <p className="mt-1 text-xs italic text-oro">«{g.lema}»</p>}
          </div>
        </div>
        <div className="divisor my-4" />
        <div className="flex items-end justify-between">
          <div>
            {p?.oficial ? <div><p className="eyebrow mb-1">Puesto en {g.provincias?.nombre}</p><p className="cifra texto-oro text-[44px]">#{p.posicion}<span className="ml-1 text-sm font-normal tracking-normal text-suave [-webkit-text-fill-color:var(--color-suave)]">de {totalProv}</span></p></div>
              : <p className="text-sm"><span className="pildora bg-white/5 uppercase tracking-wide text-suave">Provisional</span><span className="mt-1 block text-xs text-suave">Necesita {REGLAS.usuariosMinimosRankingGimnasio} usuarios activos ({p?.usuarios_activos ?? 0} ahora)</span></p>}
          </div>
          <div className="text-right"><p className="eyebrow mb-1">Puntos</p><p className="cifra text-[44px]">{p ? Math.round(p.total) : '–'}<span className="text-sm font-normal tracking-normal text-tenue">/100</span></p></div>
        </div>
        {esMio ? <p className="mt-4 rounded-xl border border-oro/20 bg-oro/10 py-2.5 text-center text-xs font-semibold text-oro">Es tu gimnasio · tus entrenos suman aquí</p>
          : <Boton className="mt-4" onClick={() => setHoja('unirse')}><KeyRound size={16} /> Unirme con código</Boton>}
      </section>

      {/* Estadísticas */}
      {p && (
        <section className="card mt-4 animar-entrada p-5">
          <p className="eyebrow">Esta semana · {fechaBonita(p.semana_inicio)}</p>
          <div className="mt-4 space-y-4">
            {COMPONENTES.map(([k, t, peso]) => (
              <div key={k}>
                <div className="flex justify-between text-sm"><span>{t} <span className="text-xs text-suave">({peso})</span></span><span className="cifra text-base">{Math.round(p[k])}<span className="text-xs font-normal text-tenue">/100</span></span></div>
                <div className="barra mt-1.5"><span className="bg-oro" style={{ width: `${Math.min(100, p[k])}%` }} /></div>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <Dato v={p.usuarios_activos} t="activos" /><Dato v={p.registrados} t="registrados" /><Dato v={Math.round(p.fuerza_media)} t="fuerza media top 10" />
          </div>
        </section>
      )}

      {evol.length > 1 && (
        <section className="card mt-4 animar-entrada p-5">
          <p className="eyebrow mb-2">Evolución</p>
          <GraficaLinea puntos={evol} unidad="pts" decimales={0} />
        </section>
      )}

      {/* Liga interna (Gimnasio Pro): la ven los socios y la administración */}
      {pro && (esMio || admin) && <LigaInterna g={g} />}

      {/* Los tres top 10 */}
      <section className="mt-4">
        <p className="eyebrow mb-2.5">Top 10 de la semana</p>
        <Pestanas className="mb-3" valor={tipo} onCambio={setTipo} opciones={TOPS.map(([valor, texto, Icono]) => ({ valor, texto, Icono }))} />
        <p className="mb-2 text-[11px] text-suave">{TOPS.find(([k]) => k === tipo)[3]}</p>
        {lista.length === 0 ? <p className="card p-6 text-center text-sm text-suave">Aún no hay nadie en este top 10 esta semana.</p> : (
          <ol className="space-y-1.5">
            {lista.map((t) => (
              <li key={t.puesto} style={{ animationDelay: `${t.puesto * 40}ms` }}
                className={`animar-entrada flex items-center gap-3 rounded-xl border px-3 py-2.5 ${t.user_id === usuario.id ? 'border-oro/50 bg-oro/5' : 'border-borde bg-tarjeta'}`}>
                <span className={`cifra w-6 shrink-0 text-center text-base ${['texto-oro text-lg', 'text-plata', 'text-bronce'][t.puesto - 1] ?? 'text-tenue'}`}>{t.puesto}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{t.alias}{t.user_id === usuario.id && <span className="ml-1 text-xs text-oro">(tú)</span>}
                  {t.verificado && <BadgeCheck size={14} className="ml-1 inline text-ligas" aria-label="Verificado con vídeo" />}</span>
                <span className="text-right"><span className="cifra text-base">{Math.round(t.valor)}</span><span className="block text-[10px] text-suave">{t.detalle}</span></span>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-3 text-center text-[11px] text-suave"><BadgeCheck size={12} className="inline text-ligas" /> = récord verificado con vídeo. Solo salen quienes eligieron aparecer con su alias.</p>
      </section>

      {esMio && (
        <button onClick={() => setHoja('salir')} className="mx-auto mt-6 flex items-center gap-1.5 text-xs text-suave"><LogOut size={13} /> Salir de este gimnasio</button>
      )}

      {hoja === 'unirse' && <UnirseHoja onCerrar={() => setHoja(null)} puedeCambiar={puedeCambiar} fechaCambio={fechaCambio}
        onHecho={() => { setYo({ ...yo, gimnasio_id: id, gimnasio_desde: new Date().toISOString() }); setHoja('bienvenida') }} />}
      {hoja === 'bienvenida' && (
        <Hoja titulo="¡Ya eres de este gimnasio!" onCerrar={() => setHoja(null)}>
          <div className="space-y-3 pb-2 text-center">
            <span className="icono-chip celebracion mx-auto h-16 w-16 text-oro"><PartyPopper size={30} /></span>
            <p className="text-sm text-suave">Desde ahora cada entreno tuyo suma para <b className="text-texto">{g.nombre}</b>. Si elegiste aparecer en los rankings con tu alias, también podrás salir en sus top 10.</p>
            <Boton onClick={() => setHoja(null)}>¡Vamos!</Boton>
          </div>
        </Hoja>
      )}
      {hoja === 'salir' && (
        <Hoja titulo="Salir del gimnasio" onCerrar={() => setHoja(null)}>
          <div className="space-y-3 pb-2">
            <p className="text-sm text-suave">{puedeCambiar ? 'Dejarás de sumar puntos para este gimnasio. Luego podrás unirte a otro con su código.' : `Aún no puedes: hay que esperar 30 días desde que te uniste. Podrás a partir del ${fechaBonita(fechaCambio)}.`}</p>
            {puedeCambiar && <button onClick={salir} className="flex w-full items-center justify-center gap-2 rounded-xl border border-baja/50 py-3 text-sm font-semibold text-baja"><LogOut size={16} /> Salir</button>}
          </div>
        </Hoja>
      )}
    </div>
  )
}

function Dato({ v, t }) {
  return <div className="rounded-xl border border-white/5 bg-capa py-2.5"><p className="cifra text-xl">{v}</p><p className="text-[10px] leading-tight text-suave">{t}</p></div>
}

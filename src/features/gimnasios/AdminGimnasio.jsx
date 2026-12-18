import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { ChevronLeft, RefreshCw, Copy, Download, Check, Upload, Ban, Play, ShieldAlert, UserPlus, Trash2, FlaskConical, Printer } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider.jsx'
import Cargando from '../../components/Cargando.jsx'
import Boton from '../../components/Boton.jsx'
import Campo from '../../components/Campo.jsx'
import Hoja from '../../components/Hoja.jsx'
import { soyAdmin } from '../entreno/api.js'
import { fechaBonita } from '../ligas/fechas.js'
import LogoGimnasio from './LogoGimnasio.jsx'
import * as api from './api.js'
import { PlanProGimnasio, MarcaGimnasio, EstadisticasPro } from './Pro.jsx'

// Panel de administración de un gimnasio: código/QR, estadísticas, datos, moderación
export default function AdminGimnasio() {
  const { id } = useParams()
  const { usuario } = useAuth()
  const navegar = useNavigate()
  const [g, setG] = useState(null)
  const [cod, setCod] = useState(null)
  const [qr, setQr] = useState(null)
  const [stats, setStats] = useState(null)
  const [records, setRecords] = useState([])
  const [general, setGeneral] = useState(false)
  const [pro, setPro] = useState(false)
  const [sus, setSus] = useState(null)
  const [params, setParams] = useSearchParams()
  const [hoja, setHoja] = useState(null)
  const [aviso, setAviso] = useState(null)
  const [error, setError] = useState(null)
  const enlace = cod ? `${window.location.origin}/gimnasio/${cod.codigo}` : ''

  const cargar = async () => {
    try {
      if (!(await api.administro(id))) return setError('Este panel es solo para la administración del gimnasio.')
      const [gym, c, s, r, gen, esPro, sg] = await Promise.all([api.gimnasio(id), api.codigo(id), api.estadisticas(id), api.recordsGimnasio(id), soyAdmin(usuario.id),
        api.esPro(id).catch(() => false), api.suscripcionGimnasio(id).catch(() => null)])
      setG(gym); setCod(c); setStats(s); setRecords(r); setGeneral(gen); setPro(esPro); setSus(sg)
    } catch (e) { setError(e.message) }
  }
  useEffect(() => { cargar() }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  // Vuelta del pago de Stripe: el webhook activa Pro en unos segundos
  useEffect(() => {
    const r = params.get('pro'); if (!r) return
    setParams({}, { replace: true })
    if (r === 'ok') { avisar('¡Pago recibido! Gimnasio Pro se activa en unos segundos.'); const t = setTimeout(cargar, 4000); return () => clearTimeout(t) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (enlace) QRCode.toDataURL(enlace, { width: 480, margin: 1, color: { dark: '#0A0A0B', light: '#F5F3EE' } }).then(setQr) }, [enlace])

  const avisar = (t) => { setAviso(t); setTimeout(() => setAviso(null), 2500) }
  if (error) return <div><p className="rounded-xl border border-baja/40 p-3 text-sm text-baja">{error}</p><Link to={`/gimnasios/${id}`} className="mt-4 block text-sm text-ligas">← Volver a la ficha</Link></div>
  if (!g) return <Cargando />

  return (
    <>
      <div className="mb-4 flex items-center gap-3">
        <Link to={`/gimnasios/${id}`} aria-label="Volver" className="grid h-9 w-9 place-items-center rounded-full bg-tarjeta text-suave"><ChevronLeft size={20} /></Link>
        <div className="min-w-0"><p className="eyebrow text-oro">Panel del gimnasio</p><h1 className="truncate font-titulo text-lg font-bold">{g.nombre}</h1></div>
      </div>
      {aviso && <p className="mb-3 rounded-xl border border-progreso/40 p-3 text-sm text-progreso">{aviso}</p>}

      {/* Código y QR */}
      <section className="animar-entrada card p-5 text-center">
        <p className="eyebrow">Código para unirse</p>
        <p className="mt-2 font-titulo text-4xl font-bold tracking-[.3em] text-oro">{cod?.codigo}</p>
        {qr && <img src={qr} alt={`QR para unirse a ${g.nombre}`} className="mx-auto mt-4 w-48 rounded-xl" />}
        <p className="mt-2 break-all text-[11px] text-suave">{enlace}</p>
        <p className="mt-2 text-xs text-suave">Imprime el QR y ponlo en recepción: al escanearlo con la cámara, la persona entra directamente en tu gimnasio.</p>
        <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
          <a href={qr} download={`qr-${cod?.codigo}.png`} className="flex flex-col items-center gap-1 rounded-xl border border-borde py-2.5"><Download size={16} /> Descargar</a>
          <button onClick={() => imprimir(g.nombre, cod.codigo, qr)} className="flex flex-col items-center gap-1 rounded-xl border border-borde py-2.5"><Printer size={16} /> Imprimir</button>
          <button onClick={async () => { await navigator.clipboard?.writeText(enlace); avisar('Enlace copiado') }} className="flex flex-col items-center gap-1 rounded-xl border border-borde py-2.5"><Copy size={16} /> Copiar</button>
        </div>
        <button onClick={() => setHoja('codigo')} className="mt-3 inline-flex items-center gap-1 text-xs text-suave"><RefreshCw size={12} /> Cambiar el código</button>
      </section>

      {/* Estadísticas */}
      {stats && (
        <section className="mt-4 animar-entrada card p-5">
          <p className="eyebrow">Estadísticas</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <Dato v={stats.registrados} t="registrados" /><Dato v={stats.activos_semana} t="activos esta semana" />
            <Dato v={stats.registrados ? `${Math.round((stats.activos_semana / stats.registrados) * 100)} %` : '–'} t="participación" />
            <Dato v={stats.nuevos_30d} t="nuevos (30 días)" /><Dato v={stats.entrenos_semana} t="entrenos esta semana" /><Dato v={stats.videos} t="vídeos subidos" />
          </div>
          <p className="mt-3 text-[11px] text-suave">{stats.publicos} de {stats.registrados} aparecen con su alias en los rankings; el resto cuenta para la puntuación pero no sale en los top 10.</p>
        </section>
      )}

      {/* Gimnasio Pro: plan, estadísticas avanzadas y marca */}
      <PlanProGimnasio g={g} pro={pro} sus={sus} general={general} onCambio={cargar} />
      <EstadisticasPro g={g} pro={pro || general} />

      {/* Datos del gimnasio */}
      <DatosGimnasio g={g} onGuardado={(x) => { setG(x); avisar('Guardado') }} />
      <MarcaGimnasio g={g} pro={pro || general} onGuardado={(x) => { setG(x); avisar('Marca guardada') }} />

      {/* Moderación */}
      <section className="mt-4 animar-entrada card p-5">
        <p className="flex items-center gap-2 eyebrow"><ShieldAlert size={14} /> Récords de las últimas 3 semanas</p>
        <p className="mt-1 text-[11px] text-suave">Primero los marcados como sospechosos (mejora de más del 10 % en una semana). Si un registro no es real, anúlalo: deja de contar para la clasificación y los top 10.</p>
        {records.length === 0 ? <p className="py-4 text-center text-sm text-suave">No hay récords recientes.</p> : (
          <ul className="mt-3 divide-y divide-borde">
            {records.slice(0, 25).map((r) => (
              <li key={r.serie_id} className={`py-2.5 ${r.anulada ? 'opacity-50' : ''}`}>
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm"><b>{r.alias}</b> · {r.ejercicio}{r.marcada_revision && <span className="ml-1 rounded bg-oro/15 px-1 text-[10px] text-oro">REVISAR</span>}{r.anulada && <span className="ml-1 rounded bg-baja/15 px-1 text-[10px] text-baja">ANULADO</span>}</p>
                    <p className="text-[11px] text-suave">{Number(r.peso_kg)} kg × {r.repeticiones} → 1RM {Math.round(r.rm_estimado)} kg ({r.ratio}× su peso) · {fechaBonita(r.fecha)}</p>
                  </div>
                  {r.video_ruta && <button aria-label="Ver vídeo" onClick={async () => setHoja({ video: await api.urlVideo(r.video_ruta) })} className="grid h-8 w-8 place-items-center rounded-full bg-ligas/15 text-ligas"><Play size={14} /></button>}
                  {!r.anulada && <button aria-label="Anular" onClick={() => setHoja({ anular: r })} className="grid h-8 w-8 place-items-center rounded-full bg-baja/10 text-baja"><Ban size={14} /></button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Solo para el administrador general */}
      {general && (
        <section className="mt-4 animar-entrada space-y-2 rounded-2xl border border-oro/30 bg-tarjeta p-5">
          <p className="eyebrow text-oro">Administrador general</p>
          <button onClick={() => setHoja('admin')} className="flex w-full items-center gap-2 rounded-xl border border-borde px-3 py-3 text-sm"><UserPlus size={16} /> Nombrar administrador de este gimnasio</button>
          <button onClick={() => setHoja('prueba')} className="flex w-full items-center gap-2 rounded-xl border border-borde px-3 py-3 text-sm"><FlaskConical size={16} /> Borrar todos los datos de prueba</button>
          <button onClick={() => setHoja('borrar')} className="flex w-full items-center gap-2 rounded-xl border border-baja/40 px-3 py-3 text-sm text-baja"><Trash2 size={16} /> Borrar este gimnasio</button>
        </section>
      )}

      {hoja === 'codigo' && <Confirmar titulo="Cambiar el código" texto="El código y el QR actuales dejarán de funcionar. Quien ya está dentro sigue dentro." boton="Cambiar código"
        onCerrar={() => setHoja(null)} onSi={async () => { await api.regenerarCodigo(id); setHoja(null); cargar(); avisar('Código cambiado') }} />}
      {hoja?.anular && <Anular r={hoja.anular} onCerrar={() => setHoja(null)} onHecho={() => { setHoja(null); cargar(); avisar('Registro anulado') }} />}
      {hoja?.video && (
        <Hoja titulo="Vídeo de verificación" onCerrar={() => setHoja(null)}>
          <video src={hoja.video} controls autoPlay playsInline className="mb-3 max-h-[60vh] w-full rounded-xl bg-black" />
        </Hoja>
      )}
      {hoja === 'admin' && <NombrarAdmin gymId={id} onCerrar={() => setHoja(null)} onHecho={() => { setHoja(null); avisar('Administrador añadido') }} />}
      {hoja === 'prueba' && <Confirmar titulo="Borrar datos de prueba" texto="Se borrarán los gimnasios de prueba de Sevilla y Cádiz y sus 81 atletas ficticios. Los usuarios reales no se tocan." boton="Borrar datos de prueba"
        onCerrar={() => setHoja(null)} onSi={async () => { const r = await api.borrarDatosPrueba(); navegar('/gimnasios', { replace: true, state: r }) }} />}
      {hoja === 'borrar' && <Confirmar titulo="Borrar gimnasio" texto="Se borrará el gimnasio y su clasificación. Sus miembros se quedan sin gimnasio (sus entrenos no se borran)." boton="Borrar gimnasio"
        onCerrar={() => setHoja(null)} onSi={async () => { await api.borrarGimnasio(id); navegar('/gimnasios', { replace: true }) }} />}
    </>
  )
}

function Dato({ v, t }) {
  return <div className="rounded-xl border border-white/5 bg-capa py-2.5"><p className="cifra text-xl">{v}</p><p className="px-1 text-[10px] leading-tight text-suave">{t}</p></div>
}

function DatosGimnasio({ g, onGuardado }) {
  const [f, setF] = useState({ nombre: g.nombre, direccion: g.direccion ?? '', descripcion: g.descripcion ?? '' })
  const [error, setError] = useState(null)
  const [subiendo, setSubiendo] = useState(false)
  const input = useRef(null)
  async function guardar() {
    try { onGuardado(await api.editarGimnasio(g.id, { nombre: f.nombre.trim(), direccion: f.direccion.trim() || null, descripcion: f.descripcion.trim() || null })) } catch (e) { setError(e.message) }
  }
  async function logo(e) {
    const a = e.target.files?.[0]; if (!a) return
    if (a.size > 2 * 1024 * 1024) return setError('El logo debe pesar menos de 2 MB.')
    setSubiendo(true)
    try { onGuardado(await api.subirLogo(g.id, a)) } catch (err) { setError(err.message) }
    setSubiendo(false)
  }
  return (
    <section className="mt-4 animar-entrada space-y-3 card p-5">
      <p className="eyebrow">Datos del gimnasio</p>
      <div className="flex items-center gap-3">
        <LogoGimnasio g={g} tam="h-14 w-14" texto="text-xl" />
        <button onClick={() => input.current?.click()} className="flex items-center gap-1.5 rounded-xl border border-borde px-3 py-2 text-sm"><Upload size={15} /> {subiendo ? 'Subiendo…' : 'Cambiar logo'}</button>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={logo} />
      </div>
      <Campo etiqueta="Nombre" value={f.nombre} maxLength={60} onChange={(e) => setF({ ...f, nombre: e.target.value })} />
      <Campo etiqueta="Dirección" value={f.direccion} maxLength={120} onChange={(e) => setF({ ...f, direccion: e.target.value })} />
      <Campo etiqueta="Descripción corta" value={f.descripcion} maxLength={300} onChange={(e) => setF({ ...f, descripcion: e.target.value })} />
      {error && <p className="text-sm text-baja">{error}</p>}
      <Boton variante="borde" onClick={guardar}><Check size={16} /> Guardar cambios</Boton>
    </section>
  )
}

function Anular({ r, onCerrar, onHecho }) {
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState(null)
  return (
    <Hoja titulo="Anular registro" onCerrar={onCerrar}>
      <div className="space-y-3 pb-2">
        <p className="text-sm text-suave"><b className="text-texto">{r.alias}</b> · {r.ejercicio}: {Number(r.peso_kg)} kg × {r.repeticiones} (1RM {Math.round(r.rm_estimado)} kg). Dejará de contar para la clasificación del gimnasio, sus top 10 y las ligas.</p>
        <Campo etiqueta="Motivo (opcional)" value={motivo} maxLength={200} onChange={(e) => setMotivo(e.target.value)} placeholder="No coincide con lo visto en sala" />
        {error && <p className="text-sm text-baja">{error}</p>}
        <button onClick={async () => { try { await api.anularSerie(r.serie_id, motivo); onHecho() } catch (e) { setError(e.message) } }}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-baja/50 py-3 text-sm font-semibold text-baja"><Ban size={16} /> Anular registro</button>
      </div>
    </Hoja>
  )
}

function NombrarAdmin({ gymId, onCerrar, onHecho }) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState(null)
  return (
    <Hoja titulo="Nombrar administrador" onCerrar={onCerrar}>
      <div className="space-y-3 pb-2">
        <p className="text-sm text-suave">La persona debe tener ya una cuenta en CASTA. Podrá ver el código, las estadísticas y moderar los récords de este gimnasio.</p>
        <Campo etiqueta="Email de su cuenta" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        {error && <p className="text-sm text-baja">{error}</p>}
        <Boton onClick={async () => { try { await api.asignarAdmin(gymId, email); onHecho() } catch (e) { setError(e.message) } }}>Nombrar</Boton>
      </div>
    </Hoja>
  )
}

function Confirmar({ titulo, texto, boton, onSi, onCerrar }) {
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)
  return (
    <Hoja titulo={titulo} onCerrar={onCerrar}>
      <div className="space-y-3 pb-2">
        <p className="text-sm text-suave">{texto}</p>
        {error && <p className="text-sm text-baja">{error}</p>}
        <button disabled={enviando} onClick={async () => { setEnviando(true); try { await onSi() } catch (e) { setError(e.message); setEnviando(false) } }}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-baja/50 py-3 text-sm font-semibold text-baja disabled:opacity-50">{enviando ? 'Un momento…' : boton}</button>
      </div>
    </Hoja>
  )
}

// Abre una hoja lista para imprimir con el QR (para recepción)
function imprimir(nombre, codigo, qr) {
  const w = window.open('', '_blank')
  if (!w) return
  w.document.write(`<html><head><title>QR ${nombre}</title></head><body style="font-family:sans-serif;text-align:center;padding:40px">
    <h1 style="margin:0">${nombre.replace(/</g, '&lt;')}</h1><p style="font-size:20px">Únete a nuestra liga en CASTA</p>
    <img src="${qr}" style="width:320px"/><p style="font-size:18px">o escribe el código</p><p style="font-size:44px;letter-spacing:10px;font-weight:bold">${codigo}</p>
    <script>setTimeout(()=>print(),300)</script></body></html>`)
  w.document.close()
}

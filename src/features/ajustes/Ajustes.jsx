import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Bell, BellOff, Smartphone, UserRound, ShieldCheck, Download, Trash2, LogOut, ChevronRight, Sparkles, FileText, Send, Settings2, Share2,
} from 'lucide-react'
import { useAuth } from '../auth/AuthProvider.jsx'
import Tarjeta from '../../components/Tarjeta.jsx'
import Boton from '../../components/Boton.jsx'
import Campo from '../../components/Campo.jsx'
import Opciones from '../../components/Opciones.jsx'
import Hoja from '../../components/Hoja.jsx'
import InstalarApp from './InstalarApp.jsx'
import {
  soportaAvisos, estadoAvisos, activarAvisos, desactivarAvisos, avisoDePrueba, leerRecordatorios, guardarRecordatorios,
} from '../../lib/push.js'
import { miPerfil, guardarPerfil, descargarMisDatos, borrarMiCuenta } from './api.js'
import { usePlan, premiumVigente } from '../../lib/plan.jsx'
import MiSuscripcion from '../premium/MiSuscripcion.jsx'
import Personalizar from '../premium/Personalizar.jsx'
import ConsentimientoAnuncios from '../anuncios/ConsentimientoAnuncios.jsx'
import { pagos } from '../premium/api.js'
import { ADSENSE } from '../../config/monetizacion.js'
import AvisoLunes from '../compartir/AvisoLunes.jsx'
import TarjetaSemanal from '../compartir/TarjetaSemanal.jsx'

const DIAS = [['L', 1], ['M', 2], ['X', 3], ['J', 4], ['V', 5], ['S', 6], ['D', 7]]

export default function Ajustes() {
  const { usuario, salir } = useAuth()
  const navegar = useNavigate()
  const plan = usePlan()
  const [consentir, setConsentir] = useState(false)
  const [tarjeta, setTarjeta] = useState(false)
  return (
    <div className="space-y-4 pb-6">
      <div className="card-oro relative flex items-center gap-4 overflow-hidden p-5 animar-entrada">
        <span className="rounded-full bg-gradient-to-br from-oro-claro via-oro to-oro-hondo p-[2px] shadow-[0_0_28px_-6px_rgba(var(--oro-rgb),.6)]">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-elevada font-titulo text-2xl font-bold">{usuario.email?.[0]?.toUpperCase()}</span>
        </span>
        <div className="min-w-0">
          <p className="eyebrow text-oro">Tu cuenta</p>
          <h1 className="font-titulo text-[28px] font-bold leading-tight">Perfil</h1>
          <p className="truncate text-sm text-suave">{usuario.email}</p>
        </div>
      </div>

      <AvisoLunes />

      <MiSuscripcion />

      <SeccionAvisos />

      <Tarjeta>
        <Cabecera Icono={Smartphone} titulo="Instalar la app" />
        <InstalarApp />
      </Tarjeta>

      <SeccionPerfil />

      <Personalizar />

      <Tarjeta className="!p-0">
        <Fila Icono={Share2} texto="Compartir mi semana (imagen para historias)" onClick={() => setTarjeta(true)} />
        {plan.esAdmin && <Fila Icono={Settings2} texto="Panel de administración (monetización)" a="/admin" />}
        {plan.ajustes.anuncios_activos && plan.ajustes.anuncios_red && ADSENSE.cliente && !plan.premium && (
          <Fila Icono={ShieldCheck} texto={`Anuncios de Google: ${plan.perfil?.anuncios_consentimiento === 'aceptado' ? 'aceptados' : 'rechazados'}`} onClick={() => setConsentir(true)} />
        )}
        <Fila Icono={Sparkles} texto="Ver el tutorial otra vez" onClick={() => { localStorage.removeItem('casta.tutorial'); navegar('/progreso?tutorial=1') }} />
        <Fila Icono={ShieldCheck} texto="Política de privacidad" a="/privacidad" />
        <Fila Icono={FileText} texto="Términos de uso" a="/terminos" />
        <Fila Icono={FileText} texto="Aviso legal" a="/aviso-legal" ultima />
      </Tarjeta>

      <SeccionDatos />
      {consentir && <ConsentimientoAnuncios onCerrar={() => setConsentir(false)} />}
      {tarjeta && <TarjetaSemanal onCerrar={() => setTarjeta(false)} />}

      <Boton variante="borde" onClick={salir}><LogOut size={18} /> Cerrar sesión</Boton>
      <p className="text-center text-xs text-suave/70">CASTA · versión {__VERSION__}</p>
    </div>
  )
}

function Cabecera({ Icono, titulo, detalle }) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-oro/10 text-oro"><Icono size={18} /></span>
      <div>
        <h2 className="font-titulo text-lg font-semibold leading-tight">{titulo}</h2>
        {detalle && <p className="mt-0.5 text-xs text-suave">{detalle}</p>}
      </div>
    </div>
  )
}

function Fila({ Icono, texto, a, onClick, ultima }) {
  const clase = `flex w-full items-center gap-3 px-5 py-4 text-left text-sm ${ultima ? '' : 'border-b border-borde'}`
  const contenido = (<><Icono size={18} className="text-suave" /><span className="flex-1">{texto}</span><ChevronRight size={16} className="text-suave" /></>)
  return a ? <Link to={a} className={clase}>{contenido}</Link> : <button onClick={onClick} className={clase}>{contenido}</button>
}

function Interruptor({ activo, onCambio, etiqueta }) {
  return (
    <button type="button" role="switch" aria-checked={activo} aria-label={etiqueta} onClick={() => onCambio(!activo)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${activo ? 'bg-oro' : 'bg-borde'}`}>
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-texto shadow transition-all ${activo ? 'left-6' : 'left-1'}`} />
    </button>
  )
}

// ---------------------------------------------------------------------
// Avisos y recordatorios
// ---------------------------------------------------------------------
function SeccionAvisos() {
  const [estado, setEstado] = useState(null)
  const [rec, setRec] = useState(null)
  const [mensaje, setMensaje] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [cambiado, setCambiado] = useState(false)
  const soporte = soportaAvisos()

  useEffect(() => {
    estadoAvisos().then(setEstado)
    leerRecordatorios().then(setRec)
  }, [])

  async function encender() {
    setOcupado(true); setMensaje(null)
    const r = await activarAvisos()
    if (r.error === 'bloqueados') setMensaje({ tipo: 'error', texto: 'Tu navegador tiene los avisos bloqueados para CASTA. Actívalos en los ajustes del navegador (icono del candado junto a la dirección).' })
    else if (r.error === 'cancelado') setMensaje({ tipo: 'error', texto: 'No has dado permiso. Puedes intentarlo otra vez cuando quieras.' })
    else if (r.error) setMensaje({ tipo: 'error', texto: r.error })
    else {
      await guardarRecordatorios(rec)
      setMensaje({ tipo: 'ok', texto: 'Avisos activados en este dispositivo.' })
    }
    setEstado(await estadoAvisos())
    setOcupado(false)
  }

  async function apagar() {
    setOcupado(true)
    await desactivarAvisos()
    setEstado(await estadoAvisos())
    setMensaje(null)
    setOcupado(false)
  }

  async function probar() {
    setOcupado(true); setMensaje(null)
    const r = await avisoDePrueba()
    setMensaje(r?.enviados ? { tipo: 'ok', texto: 'Aviso enviado. Te llegará en unos segundos.' } : { tipo: 'error', texto: r?.error || 'No se pudo enviar.' })
    setOcupado(false)
  }

  async function guardar() {
    setOcupado(true)
    const error = await guardarRecordatorios(rec)
    setMensaje(error ? { tipo: 'error', texto: error } : { tipo: 'ok', texto: 'Horarios guardados.' })
    setCambiado(false)
    setOcupado(false)
  }

  const cambiar = (c) => { setRec({ ...rec, ...c }); setCambiado(true) }
  const alternarDia = (d) => {
    const dias = rec.entreno_dias.includes(d) ? rec.entreno_dias.filter((x) => x !== d) : [...rec.entreno_dias, d].sort()
    cambiar({ entreno_dias: dias })
  }

  return (
    <Tarjeta>
      <Cabecera Icono={Bell} titulo="Avisos y recordatorios" detalle="Te avisamos solo si aún no lo has hecho ese día." />

      {estado === null || rec === null ? <div className="esqueleto h-24" /> : (
        <>
          {!soporte.ok && soporte.motivo === 'instalar' && (
            <p className="rounded-xl border border-ligas/40 bg-ligas/10 p-3 text-sm text-texto">
              En iPhone los avisos solo funcionan con CASTA <b>instalada en la pantalla de inicio</b>. Sigue los pasos de “Instalar la app” y vuelve aquí desde el icono.
            </p>
          )}
          {!soporte.ok && soporte.motivo === 'navegador' && (
            <p className="rounded-xl border border-borde p-3 text-sm text-suave">Este navegador no admite avisos. Prueba con Chrome, Edge, Firefox o Safari actualizado.</p>
          )}
          {estado === 'bloqueados' && (
            <p className="rounded-xl border border-baja/40 p-3 text-sm text-baja">Los avisos están bloqueados en este navegador. Desbloquéalos en sus ajustes (icono del candado junto a la dirección web) y recarga.</p>
          )}
          {soporte.ok && estado === 'apagados' && (
            <Boton onClick={encender} disabled={ocupado}><Bell size={18} /> Activar avisos en este dispositivo</Boton>
          )}
          {estado === 'activos' && (
            <div className="flex gap-2">
              <Boton variante="borde" onClick={probar} disabled={ocupado}><Send size={16} /> Probar</Boton>
              <Boton variante="borde" onClick={apagar} disabled={ocupado}><BellOff size={16} /> Desactivar</Boton>
            </div>
          )}

          <div className="mt-5 space-y-5">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div><p className="text-sm font-semibold">Hora de entrenar</p><p className="text-xs text-suave">Los días que elijas</p></div>
                <Interruptor etiqueta="Hora de entrenar" activo={rec.entreno} onCambio={(v) => cambiar({ entreno: v })} />
              </div>
              {rec.entreno && (
                <div className="mt-3 space-y-3">
                  <div className="flex justify-between gap-1">
                    {DIAS.map(([letra, d]) => (
                      <button key={d} type="button" onClick={() => alternarDia(d)} aria-pressed={rec.entreno_dias.includes(d)}
                        className={`h-10 w-10 rounded-full text-sm font-semibold ${rec.entreno_dias.includes(d) ? 'bg-oro text-fondo' : 'bg-fondo text-suave'}`}>{letra}</button>
                    ))}
                  </div>
                  <Campo etiqueta="A las" type="time" value={rec.entreno_hora.slice(0, 5)} onChange={(e) => cambiar({ entreno_hora: e.target.value })} />
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-3">
                <div><p className="text-sm font-semibold">Apuntar comidas</p><p className="text-xs text-suave">Si ese día no has apuntado nada</p></div>
                <Interruptor etiqueta="Apuntar comidas" activo={rec.comida} onCambio={(v) => cambiar({ comida: v })} />
              </div>
              {rec.comida && <div className="mt-3"><Campo etiqueta="A las" type="time" value={rec.comida_hora.slice(0, 5)} onChange={(e) => cambiar({ comida_hora: e.target.value })} /></div>}
            </div>

            <div className="flex items-center justify-between gap-3">
              <div><p className="text-sm font-semibold">Cierre de semana</p><p className="text-xs text-suave">Domingo a las {rec.semana_hora.slice(0, 5)}: últimas horas para sumar puntos</p></div>
              <Interruptor etiqueta="Cierre de semana" activo={rec.semana} onCambio={(v) => cambiar({ semana: v })} />
            </div>

            {cambiado && <Boton onClick={guardar} disabled={ocupado}>Guardar horarios</Boton>}
          </div>
        </>
      )}

      {mensaje && (
        <p className={`mt-4 rounded-xl border p-3 text-sm ${mensaje.tipo === 'ok' ? 'border-progreso/40 text-progreso' : 'border-baja/40 text-baja'}`}>{mensaje.texto}</p>
      )}
    </Tarjeta>
  )
}

// ---------------------------------------------------------------------
// Perfil: alias y visibilidad
// ---------------------------------------------------------------------
function SeccionPerfil() {
  const { usuario } = useAuth()
  const [perfil, setPerfil] = useState(null)
  const [alias, setAlias] = useState('')
  const [visibilidad, setVisibilidad] = useState('privado')
  const [mensaje, setMensaje] = useState(null)

  useEffect(() => {
    miPerfil(usuario.id).then((p) => { setPerfil(p); setAlias(p.alias ?? ''); setVisibilidad(p.visibilidad) }).catch(() => {})
  }, [usuario.id])

  if (!perfil) return <div className="esqueleto h-40" />
  const valido = /^[A-Za-z0-9_.ñÑ-]{3,20}$/.test(alias)
  const cambiado = alias !== perfil.alias || visibilidad !== perfil.visibilidad

  async function guardar() {
    const error = await guardarPerfil(usuario.id, { alias, visibilidad })
    if (error) return setMensaje({ tipo: 'error', texto: error })
    setPerfil({ ...perfil, alias, visibilidad })
    setMensaje({ tipo: 'ok', texto: 'Guardado.' })
  }

  return (
    <Tarjeta>
      <Cabecera Icono={UserRound} titulo="Tu perfil" detalle="Tu peso y tus medidas nunca se muestran a nadie." />
      <div className="space-y-4">
        <Campo etiqueta="Alias" value={alias} maxLength={20} onChange={(e) => { setAlias(e.target.value.trim()); setMensaje(null) }} />
        {alias && !valido && <p className="-mt-2 text-xs text-baja">De 3 a 20 caracteres: letras, números, puntos, guiones o _</p>}
        <Opciones etiqueta="En los rankings de gimnasios aparezco…" valor={visibilidad} onCambio={(v) => { setVisibilidad(v); setMensaje(null) }}
          opciones={[{ valor: 'alias', texto: 'Con mi alias' }, { valor: 'privado', texto: 'En privado' }]} />
        {cambiado && <Boton onClick={guardar} disabled={!valido}>Guardar cambios</Boton>}
        {mensaje && <p className={`text-sm ${mensaje.tipo === 'ok' ? 'text-progreso' : 'text-baja'}`}>{mensaje.texto}</p>}
      </div>
    </Tarjeta>
  )
}

// ---------------------------------------------------------------------
// Tus datos (RGPD): descargar y borrar
// ---------------------------------------------------------------------
function SeccionDatos() {
  const { usuario } = useAuth()
  const { susc } = usePlan()
  const [confirmar, setConfirmar] = useState(false)
  const [texto, setTexto] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)

  async function descargar() {
    setOcupado(true); setError(null)
    try { await descargarMisDatos() } catch (e) { setError(e.message) }
    setOcupado(false)
  }

  async function borrar() {
    setOcupado(true); setError(null)
    try {
      // Si paga Premium con tarjeta, primero se cancela el cobro en Stripe
      if (premiumVigente(susc) && susc.origen === 'stripe') await pagos('cancelar_ya')
      await borrarMiCuenta(usuario.id)
    } catch (e) { setError(e.message); setOcupado(false) }
  }

  return (
    <Tarjeta>
      <Cabecera Icono={ShieldCheck} titulo="Tus datos" detalle="Son tuyos. Puedes llevártelos o borrarlos cuando quieras." />
      <div className="space-y-2">
        <Boton variante="borde" onClick={descargar} disabled={ocupado}><Download size={18} /> Descargar mis datos</Boton>
        <button onClick={() => setConfirmar(true)} className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-baja">
          <Trash2 size={18} /> Borrar mi cuenta
        </button>
      </div>
      {error && !confirmar && <p className="mt-3 text-sm text-baja">{error}</p>}

      {confirmar && (
        <Hoja titulo="Borrar mi cuenta" onCerrar={() => { setConfirmar(false); setTexto('') }}>
          <div className="space-y-4 pb-2">
            <p className="text-sm text-suave">
              Se borrarán <b className="text-texto">para siempre</b> tu cuenta, tus entrenos, récords, medidas, fotos, vídeos, comidas y puntos.
              No se puede deshacer. Si creaste ligas con amigos, pasarán al miembro más antiguo.
            </p>
            <Campo etiqueta='Escribe BORRAR para confirmar' value={texto} onChange={(e) => setTexto(e.target.value)} autoCapitalize="characters" />
            <button onClick={borrar} disabled={texto.trim().toUpperCase() !== 'BORRAR' || ocupado}
              className="w-full rounded-xl bg-baja px-4 py-3 text-sm font-semibold text-texto disabled:opacity-40">
              {ocupado ? 'Borrando…' : 'Borrar mi cuenta para siempre'}
            </button>
            {error && <p className="text-sm text-baja">{error}</p>}
          </div>
        </Hoja>
      )}
    </Tarjeta>
  )
}

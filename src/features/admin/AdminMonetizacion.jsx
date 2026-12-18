import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Power, Euro, Gift, BarChart3, CheckCircle2, AlertTriangle, Trophy, Building2 } from 'lucide-react'
import { supabase } from '../../lib/supabase.js'
import { usePlan } from '../../lib/plan.jsx'
import { euros } from '../../config/monetizacion.js'
import Interruptor from '../../components/Interruptor.jsx'
import Boton from '../../components/Boton.jsx'
import Campo from '../../components/Campo.jsx'
import Cargando from '../../components/Cargando.jsx'
import { pagos } from '../premium/api.js'
import PanelFotoIA from './PanelFotoIA.jsx'

const INTERRUPTORES = [
  ['premium_activo', 'Premium visible', 'Enseña la pantalla de precios y los candados. Activa los límites del plan gratis (historial).'],
  ['pagos_activos', 'Cobrar con Stripe', 'Permite suscribirse. Requiere las claves de Stripe en Supabase.'],
  ['anuncios_activos', 'Anuncios suaves', 'Solo para gratuitos y solo en el resumen semanal.'],
  ['anuncios_red', 'Anuncios de Google', 'Además de los propios. Solo a quien dé su consentimiento. Requiere AdSense.'],
  ['recompensados_activos', 'Anuncios recompensados', 'Opcionales: ver un anuncio para probar un tema 24 h.'],
  ['gimnasios_pro_activo', 'Gimnasio Pro', 'Cuota mensual para gimnasios: liga interna con su marca y estadísticas avanzadas. Lo contratan desde su panel.'],
  ['retos_activos', 'Retos patrocinados', 'Muestra los retos activos de marcas a los usuarios (en Mi progreso).'],
]
const NUMEROS = [
  ['precio_mensual_cent', 'Precio mensual (céntimos)', 99, 9999],
  ['precio_anual_cent', 'Precio anual (céntimos)', 99, 99999],
  ['dias_prueba', 'Días de prueba gratis', 0, 30],
  ['historial_gratis_dias', 'Días de historial en el plan gratis', 7, 3650],
  ['miembros_liga_premium', 'Miembros máx. en ligas Premium', 12, 30],
  ['precio_gimnasio_cent', 'Gimnasio Pro: precio mensual (céntimos)', 500, 99900],
  ['dias_prueba_gimnasio', 'Gimnasio Pro: días de prueba gratis', 0, 60],
]

// Panel del administrador: los interruptores de la monetización, sin tocar código
export default function AdminMonetizacion() {
  const { esAdmin, listo, ajustes, recargar } = usePlan()
  const [borrador, setBorrador] = useState(null)
  const [resumen, setResumen] = useState(null)
  const [stripe, setStripe] = useState(null)
  const [regalo, setRegalo] = useState({ email: '', dias: 30 })
  const [mensaje, setMensaje] = useState(null)

  useEffect(() => { if (listo) setBorrador(ajustes) }, [listo, ajustes])
  useEffect(() => {
    if (!esAdmin) return
    supabase.rpc('resumen_monetizacion').then(({ data }) => setResumen(data))
    pagos('estado').then(setStripe).catch((e) => setStripe({ error: e.message }))
  }, [esAdmin])

  if (!listo) return <Cargando />
  if (!esAdmin) return <Navigate to="/ajustes" replace />
  if (!borrador) return <Cargando />

  async function guardar(cambios) {
    setMensaje(null)
    const { error } = await supabase.from('ajustes_app').update(cambios).eq('id', true)
    if (error) return setMensaje({ error: error.message.includes('ajustes_app') ? 'Falta aplicar una migración en Supabase.' : error.message })
    await recargar()
    setMensaje({ ok: 'Guardado. Los usuarios lo verán al abrir la app.' })
  }
  async function regalar(e) {
    e.preventDefault(); setMensaje(null)
    const { data, error } = await supabase.rpc('regalar_premium', { p_email: regalo.email, p_dias: Number(regalo.dias) })
    setMensaje(error ? { error: error.message } : { ok: data })
  }

  const cambiado = NUMEROS.some(([k]) => Number(borrador[k]) !== Number(ajustes[k]))
  return (
    <div className="space-y-4 pb-6">
      <Link to="/ajustes" className="inline-flex items-center gap-2 text-sm text-suave"><span className="icono-chip h-9 w-9"><ChevronLeft size={18} /></span> Perfil</Link>
      <div><p className="eyebrow text-oro/80">Solo administrador</p><h1 className="font-titulo text-[30px] font-bold leading-tight">Monetización</h1>
        <p className="mt-1 text-sm text-suave">Todo empieza apagado. Enciende cada cosa cuando quieras; se puede apagar en cualquier momento.</p></div>

      {mensaje && <p className={`rounded-2xl border p-3 text-sm ${mensaje.ok ? 'border-progreso/40 bg-progreso/5 text-progreso' : 'border-baja/40 bg-baja/5 text-baja'}`}>{mensaje.ok ?? mensaje.error}</p>}

      <section className="card p-5">
        <p className="eyebrow mb-3 flex items-center gap-2"><Power size={13} /> Interruptores</p>
        <ul className="space-y-4">
          {INTERRUPTORES.map(([k, t, d]) => (
            <li key={k} className="flex items-start gap-3">
              <div className="flex-1"><p className="text-sm font-semibold">{t}</p><p className="text-xs text-suave">{d}</p></div>
              <Interruptor activo={Boolean(ajustes[k])} etiqueta={t} onCambio={(v) => guardar({ [k]: v })} />
            </li>
          ))}
        </ul>
      </section>

      <section className="card p-5">
        <p className="eyebrow mb-3 flex items-center gap-2"><Euro size={13} /> Precios y límites</p>
        <div className="space-y-3">
          {NUMEROS.map(([k, t, min, max]) => (
            <Campo key={k} etiqueta={`${t}${k.endsWith('_cent') ? ` · ${euros(Number(borrador[k]) || 0)}` : ''}`} type="number" inputMode="numeric" min={min} max={max}
              value={borrador[k]} onChange={(e) => setBorrador({ ...borrador, [k]: e.target.value })} />
          ))}
        </div>
        <Boton className="mt-4" disabled={!cambiado} onClick={() => guardar(Object.fromEntries(NUMEROS.map(([k]) => [k, Number(borrador[k])])))}>Guardar precios y límites</Boton>
        <p className="mt-2 text-[11px] text-tenue">Cambiar el precio solo afecta a nuevas suscripciones. Precios con IVA incluido.</p>
      </section>

      <section className="card p-5">
        <p className="eyebrow mb-3 flex items-center gap-2"><BarChart3 size={13} /> Estado</p>
        {stripe && (stripe.configurado
          ? <p className="flex items-center gap-2 text-sm text-progreso"><CheckCircle2 size={16} /> Stripe conectado ({stripe.modo === 'live' ? 'cobros reales' : 'modo de prueba'}){stripe.webhook ? '' : ' · falta el secreto del webhook'}</p>
          : <p className="flex items-center gap-2 text-sm text-oro"><AlertTriangle size={16} /> {stripe.error ?? 'Stripe aún no está configurado. Sigue la guía de la Fase 9.'}</p>)}
        {resumen && (
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            {[['usuarios', 'usuarios'], ['premium', 'Premium'], ['en_prueba', 'en prueba'], ['regalo', 'de regalo'], ['cancelan', 'cancelan'], ['consienten_anuncios', 'aceptan anuncios']].map(([k, t]) => (
              <div key={k} className="rounded-xl border border-white/5 bg-capa py-2.5"><p className="cifra text-xl">{resumen[k]}</p><p className="text-[10px] text-suave">{t}</p></div>
            ))}
          </div>
        )}
      </section>

      <PanelFotoIA ajustes={ajustes} guardar={guardar} />

      <Link to="/admin/retos" className="card flex items-center gap-3 p-4">
        <span className="icono-chip h-10 w-10 text-oro"><Trophy size={18} /></span>
        <span className="flex-1"><b className="block text-sm">Retos patrocinados</b><span className="text-xs text-suave">Marcas, retos, bases e informe para el patrocinador</span></span>
        <ChevronRight size={18} className="text-tenue" />
      </Link>
      <Link to="/gimnasios" className="card flex items-center gap-3 p-4">
        <span className="icono-chip h-10 w-10 text-oro"><Building2 size={18} /></span>
        <span className="flex-1"><b className="block text-sm">Gimnasio Pro</b><span className="text-xs text-suave">Para ver su estado o regalar Pro, abre el gimnasio → Panel del gimnasio</span></span>
        <ChevronRight size={18} className="text-tenue" />
      </Link>

      <section className="card p-5">
        <p className="eyebrow mb-3 flex items-center gap-2"><Gift size={13} /> Regalar Premium</p>
        <form onSubmit={regalar} className="space-y-3">
          <Campo etiqueta="Email de la cuenta" type="email" required value={regalo.email} onChange={(e) => setRegalo({ ...regalo, email: e.target.value })} />
          <Campo etiqueta="Días (0 = quitar el regalo)" type="number" min={0} max={3650} value={regalo.dias} onChange={(e) => setRegalo({ ...regalo, dias: e.target.value })} />
          <Boton type="submit" variante="borde">Regalar</Boton>
        </form>
        <p className="mt-2 text-[11px] text-tenue">Útil para premiar a tus primeros usuarios o para probar Premium sin pagar.</p>
      </section>
    </div>
  )
}

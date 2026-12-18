import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Crown, Check, ShieldCheck, Sparkles, ChevronLeft, PartyPopper } from 'lucide-react'
import { usePlan } from '../../lib/plan.jsx'
import { VENTAJAS_PREMIUM, euros } from '../../config/monetizacion.js'
import Boton from '../../components/Boton.jsx'
import Cargando from '../../components/Cargando.jsx'
import { irAPagar } from './api.js'

// Pantalla de precios de CASTA Premium
export default function Premium() {
  const plan = usePlan()
  const { ajustes, premium, susc, listo, recargar } = plan
  const [params] = useSearchParams()
  const [elegido, setElegido] = useState('anual')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)
  const vuelveDePagar = params.get('estado') === 'ok'

  // Al volver de Stripe, el servidor tarda unos segundos en confirmar: comprobamos varias veces
  useEffect(() => {
    if (!vuelveDePagar || premium) return
    const t = setInterval(recargar, 2500)
    const fin = setTimeout(() => clearInterval(t), 30000)
    return () => { clearInterval(t); clearTimeout(fin) }
  }, [vuelveDePagar, premium, recargar])

  if (!listo) return <Cargando />

  const mensual = ajustes.precio_mensual_cent, anual = ajustes.precio_anual_cent
  const ahorro = Math.round((1 - anual / (mensual * 12)) * 100)
  const conPrueba = ajustes.dias_prueba > 0 && !susc?.prueba_usada
  const precio = elegido === 'anual' ? anual : mensual

  async function pagar() {
    setEnviando(true); setError(null)
    try { await irAPagar(elegido) } catch (e) { setError(e.message); setEnviando(false) }
  }

  return (
    <div className="pb-6">
      <Link to="/ajustes" className="mb-4 inline-flex items-center gap-2 text-sm text-suave"><span className="icono-chip h-9 w-9"><ChevronLeft size={18} /></span> Perfil</Link>

      {/* Cabecera */}
      <section className="card-oro destello relative overflow-hidden p-6 text-center animar-entrada">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-20 mx-auto h-48 w-48 rounded-full bg-oro/25 blur-3xl" />
        <span className="relative mx-auto grid h-16 w-16 place-items-center rounded-[22px] bg-oro text-fondo shadow-[0_12px_30px_-10px_var(--color-oro)]"><Crown size={30} /></span>
        <p className="eyebrow relative mt-4 text-oro">CASTA Premium</p>
        <h1 className="relative mt-1.5 font-titulo text-[30px] font-bold leading-tight">Más datos. Más estilo.<br /><span className="texto-oro">Cero ventajas.</span></h1>
        <p className="relative mt-3 text-sm leading-relaxed text-suave">Premium es para quien quiere exprimir sus números y personalizar su app. En ligas y gimnasios todos competimos igual.</p>
      </section>

      {vuelveDePagar && (
        <div className="card mt-4 flex items-center gap-3 border-progreso/40 p-4 celebracion">
          <span className="icono-chip h-11 w-11 shrink-0 text-progreso"><PartyPopper size={20} /></span>
          <p className="text-sm">{premium ? <><b>¡Bienvenido a Premium!</b> Ya tienes todo desbloqueado.</> : 'Pago recibido. Estamos activando tu Premium, tarda unos segundos…'}</p>
        </div>
      )}

      {premium ? (
        <div className="card mt-4 p-5 text-center">
          <p className="font-titulo text-lg font-semibold">Ya eres Premium {susc?.estado === 'trialing' && '(prueba gratis)'}</p>
          <p className="mt-1 text-sm text-suave">Gestiona o cancela tu suscripción en Perfil.</p>
          <Link to="/ajustes#suscripcion" className="mt-3 inline-block text-sm font-semibold text-oro">Ir a mi suscripción →</Link>
        </div>
      ) : (
        <>
          {/* Planes */}
          <div className="mt-5 grid grid-cols-2 gap-3">
            {[['anual', anual, `${euros(Math.round(anual / 12))}/mes`], ['mensual', mensual, 'Sin permanencia']].map(([k, cent, sub]) => (
              <button key={k} onClick={() => setElegido(k)} aria-pressed={elegido === k}
                className={`relative rounded-2xl border p-4 text-left transition active:scale-[.98] ${elegido === k ? 'border-oro bg-oro/[.07] shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-oro)_15%,transparent)]' : 'border-borde bg-capa'}`}>
                {k === 'anual' && ahorro > 0 && <span className="pildora absolute -top-2.5 right-3 bg-oro text-fondo">Ahorra {ahorro} %</span>}
                <p className="eyebrow">{k === 'anual' ? 'Anual' : 'Mensual'}</p>
                <p className="cifra mt-2 text-[26px]">{euros(cent)}</p>
                <p className="mt-1 text-[11px] text-suave">{k === 'anual' ? `al año · ${sub}` : `al mes · ${sub}`}</p>
                {elegido === k && <span className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-oro text-fondo"><Check size={13} strokeWidth={3} /></span>}
              </button>
            ))}
          </div>

          <Boton className="mt-4" tam="lg" onClick={pagar} disabled={enviando || !ajustes.pagos_activos}>
            {!ajustes.pagos_activos ? 'Muy pronto' : enviando ? 'Abriendo el pago seguro…' : conPrueba ? <><Sparkles size={18} /> Probar {ajustes.dias_prueba} días gratis</> : <><Crown size={18} /> Hacerme Premium</>}
          </Boton>
          {error && <p className="mt-3 rounded-2xl border border-baja/40 bg-baja/5 p-3 text-sm text-baja">{error}</p>}
          <p className="mt-3 text-center text-[11px] leading-relaxed text-tenue">
            {conPrueba ? `Hoy pagas 0 €. Después, ${euros(precio)} ${elegido === 'anual' ? 'al año' : 'al mes'}. ` : ''}
            IVA incluido. Cancela cuando quieras desde Perfil, sin llamadas. Pago seguro con Stripe.
          </p>
        </>
      )}

      {/* Qué incluye */}
      <section className="card mt-5 p-5">
        <p className="eyebrow mb-3">Qué incluye</p>
        <ul className="space-y-3.5">
          {VENTAJAS_PREMIUM.map((v) => (
            <li key={v.clave} className="flex gap-3">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-oro/15 text-oro"><Check size={14} strokeWidth={3} /></span>
              <span><b className="block text-[15px] font-semibold">{v.titulo}</b><span className="text-sm text-suave">{v.clave === 'liga_grande' ? `Amplía tus ligas hasta ${ajustes.miembros_liga_premium} miembros.` : v.texto}</span></span>
            </li>
          ))}
          {ajustes.anuncios_activos && (
            <li className="flex gap-3"><span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-oro/15 text-oro"><Check size={14} strokeWidth={3} /></span>
              <span><b className="block text-[15px] font-semibold">Sin anuncios</b><span className="text-sm text-suave">Nada entre tú y tus datos.</span></span></li>
          )}
        </ul>
      </section>

      {/* Juego limpio */}
      <section className="card mt-4 flex gap-3 p-5">
        <span className="icono-chip h-10 w-10 shrink-0 text-progreso"><ShieldCheck size={20} /></span>
        <div>
          <p className="font-semibold">Nuestra promesa de juego limpio</p>
          <p className="mt-1 text-sm leading-relaxed text-suave">Registrar entrenos y comidas, Mi progreso, ligas, gimnasios y la puntuación son <b className="text-texto">gratis e iguales para todos</b>. Pagar nunca da puntos, ni posiciones, ni nada que ayude a ganar.</p>
        </div>
      </section>
      <p className="mt-4 text-center text-[11px] text-tenue">Al suscribirte aceptas los <Link to="/terminos" className="underline">términos de uso</Link>, incluida la parte de suscripciones.</p>
    </div>
  )
}

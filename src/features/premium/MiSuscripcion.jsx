import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Crown, ChevronRight, CreditCard, XCircle, RotateCcw } from 'lucide-react'
import { usePlan } from '../../lib/plan.jsx'
import Boton from '../../components/Boton.jsx'
import Hoja from '../../components/Hoja.jsx'
import { pagos, abrirPortal } from './api.js'

const fecha = (iso) => iso ? new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) : ''

// Bloque "Tu plan" en Perfil: ver Premium, cancelar, reactivar o cambiar la tarjeta
export default function MiSuscripcion() {
  const { verPremium, premium, susc, recargar } = usePlan()
  const [hoja, setHoja] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [mensaje, setMensaje] = useState(null)
  if (!verPremium && !premium) return null

  async function hacer(accion) {
    setOcupado(true); setMensaje(null)
    try {
      if (accion === 'portal') return await abrirPortal()
      await pagos(accion)
      await recargar()
      setHoja(false)
      setMensaje({ ok: accion === 'cancelar' ? 'Suscripción cancelada. Sigues con Premium hasta el final del periodo pagado.' : '¡Perfecto! Tu Premium seguirá renovándose.' })
    } catch (e) { setMensaje({ error: e.message }) }
    setOcupado(false)
  }

  if (!premium) {
    return (
      <Link to="/premium" id="suscripcion" className="card-oro flex items-center gap-3.5 p-4 transition active:scale-[.99]">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-oro text-fondo"><Crown size={20} /></span>
        <span className="min-w-0 flex-1"><b className="block font-titulo">CASTA Premium</b><span className="text-xs text-suave">Estadísticas avanzadas, temas, insignias… Sin ventajas en la competición.</span></span>
        <ChevronRight size={18} className="text-oro" />
      </Link>
    )
  }

  const regalo = susc?.origen === 'regalo'
  const tienda = susc?.origen === 'apple' || susc?.origen === 'google'
  const prueba = susc?.estado === 'trialing'
  const fallo = susc?.estado === 'past_due'
  return (
    <section id="suscripcion" className="card-oro p-5">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-oro text-fondo"><Crown size={20} /></span>
        <div className="min-w-0 flex-1">
          <p className="eyebrow text-oro">Tu plan</p>
          <p className="font-titulo text-lg font-bold">Premium {regalo ? 'de regalo' : susc?.plan === 'anual' ? 'anual' : 'mensual'}{prueba && ' · prueba gratis'}</p>
        </div>
      </div>
      <p className="mt-3 text-sm text-suave">
        {fallo ? <span className="text-baja">No hemos podido cobrar el último pago. Actualiza tu tarjeta para no perder Premium.</span>
          : regalo ? `Activo hasta el ${fecha(susc.fin_periodo)}.`
          : susc?.cancela_al_final ? `Cancelada. Mantienes Premium hasta el ${fecha(susc.fin_periodo)} y no se te cobrará más.`
          : prueba ? `Tu prueba termina el ${fecha(susc.fin_prueba ?? susc.fin_periodo)}. Si no cancelas antes, se cobrará entonces.`
          : `Se renueva el ${fecha(susc?.fin_periodo)}.`}
      </p>
      {mensaje && <p className={`mt-3 rounded-xl border p-3 text-sm ${mensaje.ok ? 'border-progreso/40 text-progreso' : 'border-baja/40 text-baja'}`}>{mensaje.ok ?? mensaje.error}</p>}
      {tienda && <p className="mt-3 text-xs text-suave">La compraste en la tienda de tu móvil: gestiónala desde allí.</p>}
      {!regalo && !tienda && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Boton variante="borde" tam="sm" onClick={() => hacer('portal')} disabled={ocupado}><CreditCard size={15} /> Pagos y facturas</Boton>
          {susc?.cancela_al_final
            ? <Boton tam="sm" onClick={() => hacer('reactivar')} disabled={ocupado}><RotateCcw size={15} /> Reactivar</Boton>
            : <Boton variante="fantasma" tam="sm" onClick={() => setHoja(true)} disabled={ocupado}><XCircle size={15} /> Cancelar</Boton>}
        </div>
      )}
      {hoja && (
        <Hoja titulo="¿Cancelar Premium?" onCerrar={() => setHoja(false)}>
          <div className="space-y-3 pb-2">
            <p className="text-sm text-suave">No se te volverá a cobrar. {prueba ? 'Como estás en la prueba gratis, no pagarás nada.' : `Mantienes Premium hasta el ${fecha(susc?.fin_periodo)}.`} Tus entrenos, puntos y ligas no cambian.</p>
            <Boton variante="peligro" onClick={() => hacer('cancelar')} disabled={ocupado}>{ocupado ? 'Un momento…' : 'Sí, cancelar la renovación'}</Boton>
            <Boton variante="borde" onClick={() => setHoja(false)}>Seguir con Premium</Boton>
          </div>
        </Hoja>
      )}
    </section>
  )
}

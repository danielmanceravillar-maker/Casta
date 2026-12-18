import { Link } from 'react-router-dom'
import { Crown, Lock } from 'lucide-react'
import { usePlan } from '../../lib/plan.jsx'

// Envuelve un extra Premium. Si no se puede usar, enseña una vista previa borrosa y un botón a /premium.
// Si Premium está apagado (interruptor), no enseña nada: la app queda exactamente como antes.
export default function Candado({ funcion, titulo, children, vistaPrevia = null }) {
  const { verPremium, puede } = usePlan()
  if (puede(funcion)) return children // incluye a quien pagó en la web y usa la app nativa
  if (!verPremium) return null
  return (
    <div className="relative overflow-hidden rounded-2xl">
      <div aria-hidden="true" inert="" className="pointer-events-none select-none opacity-60 blur-[6px]">{vistaPrevia ?? children}</div>
      <div className="absolute inset-0 grid place-items-center rounded-2xl border border-oro/25 bg-gradient-to-b from-fondo/30 to-fondo/85 p-5 text-center">
        <div>
          <span className="icono-chip mx-auto h-11 w-11 text-oro"><Lock size={18} /></span>
          <p className="mt-2 font-titulo font-semibold">{titulo}</p>
          <Link to="/premium" className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-oro px-4 py-2 text-xs font-bold text-fondo"><Crown size={14} /> Ver CASTA Premium</Link>
        </div>
      </div>
    </div>
  )
}

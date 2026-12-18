import { createPortal } from 'react-dom'
import { HeartPulse } from 'lucide-react'
import Boton from '../../components/Boton.jsx'

// Aviso obligatorio antes de usar la nutrición por primera vez
export default function AvisoNutricion({ minimo, onAceptar }) {
  return createPortal(
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-5 backdrop-blur-sm">
      <div className="celebracion w-full max-w-sm rounded-3xl border border-borde bg-tarjeta p-6">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-progreso/15 text-progreso"><HeartPulse size={24} /></span>
        <h2 className="mt-4 font-titulo text-xl font-semibold">Antes de empezar</h2>
        <ul className="mt-3 space-y-2 text-sm text-suave">
          <li>• CASTA <b className="text-texto">no sustituye a un profesional</b> de la nutrición o la medicina. Los valores son orientativos.</li>
          <li>• Por tu salud, nunca te propondremos comer menos de <b className="text-texto">{minimo} kcal</b> al día, y comer por debajo no da puntos.</li>
          <li>• Tus comidas son <b className="text-texto">privadas</b>: nadie de tus ligas ve lo que comes ni tus calorías.</li>
          <li>• Si tienes o has tenido una relación difícil con la comida, consulta a un profesional antes de contar calorías.</li>
        </ul>
        <Boton className="mt-6" onClick={onAceptar}>Entendido</Boton>
      </div>
    </div>
  , document.body)
}

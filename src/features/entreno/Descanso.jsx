import { useEffect, useState } from 'react'
import { X, Timer } from 'lucide-react'
import { vibrar } from '../../lib/ui/contar.jsx'

const CLAVE = 'casta.descanso'
export const duracionDescanso = () => Number(localStorage.getItem(CLAVE)) || 90
export const guardarDuracion = (s) => localStorage.setItem(CLAVE, String(s))

// Cronómetro de descanso entre series. Aparece solo al guardar una serie, encima de la barra inferior.
// Vibra al terminar. ±15 s ajusta este descanso y lo recuerda para los siguientes.
export default function Descanso({ fin, onCambiar, onCerrar }) {
  const [ahora, setAhora] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), 250)
    return () => clearInterval(t)
  }, [])
  const restante = Math.max(0, Math.ceil((fin - ahora) / 1000))
  useEffect(() => { if (restante === 0) vibrar([80, 60, 80]) }, [restante])
  const total = duracionDescanso()
  const listo = restante === 0
  const mm = Math.floor(restante / 60), ss = String(restante % 60).padStart(2, '0')

  return (
    <div className="ocultar-con-teclado fixed inset-x-0 bottom-[calc(6.4rem+env(safe-area-inset-bottom))] z-30 px-4 animar-entrada">
      <div className={`relative mx-auto flex max-w-md items-center gap-3 overflow-hidden rounded-2xl border px-4 py-3 backdrop-blur-xl ${listo ? 'border-progreso/50 bg-[#0d1a14]/95' : 'border-white/[.08] bg-[#151517]/95'} shadow-[0_20px_40px_-12px_rgba(0,0,0,.9)]`}>
        <span className="absolute inset-y-0 left-0 bg-oro/[.08] transition-[width] duration-300 ease-linear" style={{ width: `${listo ? 100 : (1 - restante / total) * 100}%` }} aria-hidden="true" />
        <Timer size={20} className={`relative ${listo ? 'text-progreso' : 'text-oro'}`} />
        <div className="relative min-w-0 flex-1">
          <p className="text-[10.5px] font-semibold uppercase tracking-[.16em] text-suave">{listo ? '¡A por la siguiente!' : 'Descanso'}</p>
          <p className={`cifra text-[30px] ${listo ? 'text-progreso' : ''}`} aria-live="polite">{mm}:{ss}</p>
        </div>
        {!listo && (
          <>
            <button onClick={() => onCambiar(-15)} className="relative h-11 rounded-xl bg-white/[.06] px-3 text-sm font-semibold text-texto/90">−15</button>
            <button onClick={() => onCambiar(15)} className="relative h-11 rounded-xl bg-white/[.06] px-3 text-sm font-semibold text-texto/90">+15</button>
          </>
        )}
        <button onClick={onCerrar} aria-label="Quitar descanso" className="relative grid h-11 w-11 place-items-center rounded-xl text-suave"><X size={18} /></button>
      </div>
    </div>
  )
}

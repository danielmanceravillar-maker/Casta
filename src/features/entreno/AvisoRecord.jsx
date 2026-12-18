import { Trophy } from 'lucide-react'

// Aviso animado cuando se bate un récord personal
export default function AvisoRecord({ aviso }) {
  if (!aviso) return null
  return (
    <div key={aviso.clave} className="aviso-record fixed left-1/2 top-[max(1rem,env(safe-area-inset-top))] z-40 flex w-[90%] max-w-sm items-center gap-3 rounded-2xl border border-oro/50 bg-tarjeta px-4 py-3 shadow-2xl shadow-oro/10">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-oro/15 text-oro"><Trophy size={20} /></span>
      <div>
        <p className="font-titulo font-semibold text-oro">¡Nuevo récord personal!</p>
        <p className="text-xs text-suave">{aviso.nombre} · máximo estimado {aviso.rm} kg</p>
      </div>
    </div>
  )
}

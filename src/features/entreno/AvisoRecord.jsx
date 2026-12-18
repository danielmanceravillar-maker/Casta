import { Trophy } from 'lucide-react'

// Aviso animado cuando se bate un récord personal
export default function AvisoRecord({ aviso }) {
  if (!aviso) return null
  return (
    <div key={aviso.clave} className="aviso-record card-oro destello fixed left-1/2 top-[max(1rem,env(safe-area-inset-top))] z-40 flex w-[92%] max-w-sm items-center gap-3 px-4 py-3.5">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-oro text-fondo"><Trophy size={21} strokeWidth={2.2} /></span>
      <div className="min-w-0">
        <p className="font-titulo text-[16px] font-bold texto-oro">¡Nuevo récord personal!</p>
        <p className="truncate text-xs text-suave">{aviso.nombre} · máximo estimado <b className="text-texto">{aviso.rm} kg</b></p>
      </div>
    </div>
  )
}

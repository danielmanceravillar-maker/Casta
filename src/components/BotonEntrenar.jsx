import { Link, useLocation } from 'react-router-dom'
import { Dumbbell } from 'lucide-react'
import { leerActivo } from '../features/entreno/activo.js'

// Botón dorado flotante para empezar (o continuar) un entreno desde cualquier pantalla
export default function BotonEntrenar() {
  const { pathname } = useLocation()
  if (pathname === '/entreno') return null
  const enCurso = Boolean(leerActivo()?.id)
  return (
    <Link to="/entreno" data-tutorial="entrenar"
      className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-[max(1.25rem,calc(50%-13rem))] z-20 flex items-center gap-2 rounded-full bg-oro px-5 py-3.5 text-sm font-bold text-fondo shadow-lg shadow-black/50 transition active:scale-95">
      <Dumbbell size={18} strokeWidth={2.25} />
      {enCurso ? 'Continuar entreno' : 'Entrenar'}
    </Link>
  )
}

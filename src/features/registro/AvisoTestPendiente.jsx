import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Dumbbell, ChevronRight } from 'lucide-react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../auth/AuthProvider.jsx'

const DIAS_PARA_HACERLO = 7

// Aviso en el inicio para quien entró por invitación y dejó el test de fuerza para después
export default function AvisoTestPendiente() {
  const { usuario } = useAuth()
  const [perfil, setPerfil] = useState(null)
  useEffect(() => {
    supabase.from('perfiles').select('test_completado_en, test_aplazado_en').eq('id', usuario.id).single()
      .then(({ data }) => setPerfil(data ?? null))
  }, [usuario.id])
  if (!perfil || perfil.test_completado_en || !perfil.test_aplazado_en) return null

  const pasados = Math.floor((Date.now() - new Date(perfil.test_aplazado_en).getTime()) / 864e5)
  const quedan = Math.max(DIAS_PARA_HACERLO - pasados, 0)
  return (
    <Link to="/test-fuerza" className="card-oro animar-entrada flex items-center gap-3 p-4">
      <span className="icono-chip h-11 w-11 shrink-0 text-oro"><Dumbbell size={20} /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">Te falta tu test de fuerza</span>
        <span className="block text-xs leading-relaxed text-suave">
          {quedan > 0 ? `Son 2 minutos. Te ${quedan === 1 ? 'queda 1 día' : `quedan ${quedan} días`} de tu primera semana para hacerlo.` : 'Hazlo hoy: es tu punto de partida para que tu progreso sume puntos.'}
        </span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-oro" />
    </Link>
  )
}

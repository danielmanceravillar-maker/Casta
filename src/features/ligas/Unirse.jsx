import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { Users } from 'lucide-react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import Acceso from '../auth/Acceso.jsx'
import { PENDIENTE } from './pendiente.js'

// Enlace de invitación /unirse/CODIGO
// - Con cuenta: guarda el código y la app le mete en la liga al momento.
// - Sin cuenta: le enseña a qué liga le invitan y el registro directamente (sin la bienvenida).
//   Al terminar el registro entra en la liga y puede dejar el test de fuerza para su primera semana.
export default function Unirse() {
  const { codigo = '' } = useParams()
  const { usuario } = useAuth()
  const [info, setInfo] = useState(undefined)
  localStorage.setItem(PENDIENTE, codigo.toUpperCase())

  useEffect(() => {
    if (usuario) return
    supabase.rpc('info_invitacion', { p_codigo: codigo }).then(({ data }) => setInfo(data?.[0] ?? null))
  }, [codigo, usuario])

  if (usuario) return <Navigate to="/ligas" replace />
  localStorage.setItem('casta.bienvenida', 'vista')

  const cabecera = (
    <div className="card-oro relative mt-6 flex items-center gap-3 p-4">
      <span className="icono-chip h-11 w-11 shrink-0 text-oro"><Users size={20} /></span>
      {info === undefined ? <p className="text-sm text-suave">Cargando invitación…</p>
        : info ? (
          <div className="min-w-0">
            <p className="eyebrow text-oro/80">Te han invitado</p>
            <p className="truncate font-titulo text-lg font-bold">{info.nombre}</p>
            <p className="text-xs text-suave">{info.llena ? 'Esta liga está llena. Pide a quien te invitó que la amplíe.' : `${info.miembros} ${info.miembros === 1 ? 'persona compite' : 'personas compiten'} ya. Crea tu cuenta y entras directamente.`}</p>
          </div>
        ) : <p className="text-sm text-suave">Este enlace ya no es válido. Pide uno nuevo a quien te invitó.</p>}
    </div>
  )
  return <Acceso modoInicial="registro" cabecera={cabecera} />
}

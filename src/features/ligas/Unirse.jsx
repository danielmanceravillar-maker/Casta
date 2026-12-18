import { useEffect } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { PENDIENTE } from './pendiente.js'

// Enlace de invitación /unirse/CODIGO: guarda el código y lleva a Ligas
// (si aún no tiene cuenta, se une al terminar el registro)
export default function Unirse() {
  const { codigo } = useParams()
  useEffect(() => { localStorage.setItem(PENDIENTE, codigo) }, [codigo])
  localStorage.setItem(PENDIENTE, codigo)
  return <Navigate to="/ligas" replace />
}

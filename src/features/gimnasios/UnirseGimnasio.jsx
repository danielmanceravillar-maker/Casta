import { Navigate, useParams } from 'react-router-dom'
import { PENDIENTE_GIM } from './api.js'

// Enlace del QR del gimnasio: /gimnasio/CODIGO → guarda el código y lleva a Gimnasios
// (si aún no tiene cuenta, se une al terminar el registro)
export default function UnirseGimnasio() {
  const { codigo } = useParams()
  localStorage.setItem(PENDIENTE_GIM, codigo)
  return <Navigate to="/gimnasios" replace />
}

import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { PENDIENTE } from './pendiente.js'
import * as api from './api.js'

// Si llegó con un enlace /unirse/CODIGO, en cuanto tiene cuenta y perfil entra directamente en la liga
export default function useInvitacionPendiente() {
  const navegar = useNavigate()
  useEffect(() => {
    const codigo = localStorage.getItem(PENDIENTE)
    if (!codigo) return
    localStorage.removeItem(PENDIENTE)
    api.unirse(codigo)
      .then((id) => navegar(`/ligas/${id}?bienvenida=1`, { replace: true }))
      .catch((e) => navegar(`/ligas?error=${encodeURIComponent(e.message)}`, { replace: true }))
  }, [navegar])
}

import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase.js'

// Guarda quién ha iniciado sesión y lo comparte con toda la app
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [recuperando, setRecuperando] = useState(false) // el usuario viene del email "olvidé mi contraseña"

  useEffect(() => {
    if (!supabase) { setCargando(false); return }
    supabase.auth.getSession()
      .then(({ data }) => setSesion(data.session))
      .catch(() => setSesion(null))
      .finally(() => setCargando(false))
    const { data } = supabase.auth.onAuthStateChange((evento, nuevaSesion) => {
      setSesion(nuevaSesion)
      if (evento === 'PASSWORD_RECOVERY') setRecuperando(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const valor = {
    sesion,
    usuario: sesion?.user ?? null,
    cargando,
    recuperando,
    terminarRecuperacion: () => setRecuperando(false),
    salir: () => supabase.auth.signOut(),
  }
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)

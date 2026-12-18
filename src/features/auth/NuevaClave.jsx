import { useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from './AuthProvider.jsx'
import Boton from '../../components/Boton.jsx'
import Campo from '../../components/Campo.jsx'
import { traducirError } from './textos.js'

// Se muestra al abrir el enlace de "olvidé mi contraseña"
export default function NuevaClave() {
  const { terminarRecuperacion } = useAuth()
  const [clave, setClave] = useState('')
  const [error, setError] = useState(null)

  async function guardar(e) {
    e.preventDefault()
    const { error } = await supabase.auth.updateUser({ password: clave })
    if (error) setError(traducirError(error.message))
    else terminarRecuperacion()
  }

  return (
    <form onSubmit={guardar} className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-4 px-6">
      <h1 className="font-titulo text-2xl font-semibold">Nueva contraseña</h1>
      <Campo etiqueta="Contraseña nueva" type="password" minLength={8} required value={clave} onChange={(e) => setClave(e.target.value)} />
      <Boton type="submit">Guardar</Boton>
      {error && <p className="text-sm text-baja">{error}</p>}
    </form>
  )
}

import { useEffect, useState } from 'react'
import { supabase, supabaseConfigurado } from '../lib/supabase.js'

// Comprueba que la app habla con la base de datos contando los ejercicios base.
export default function EstadoConexion() {
  const [estado, setEstado] = useState({ tipo: 'cargando' })

  useEffect(() => {
    if (!supabaseConfigurado) {
      setEstado({ tipo: 'sin-config' })
      return
    }
    supabase
      .from('ejercicios')
      .select('id', { count: 'exact', head: true })
      .then(({ count, error }) => {
        if (error) setEstado({ tipo: 'error', mensaje: error.message })
        else setEstado({ tipo: 'ok', total: count })
      })
  }, [])

  const estilos = {
    cargando: ['bg-suave', 'Comprobando la base de datos…'],
    'sin-config': ['bg-oro', 'Falta configurar las claves de Supabase'],
    error: ['bg-baja', `Error de conexión: ${estado.mensaje}`],
    ok: ['bg-progreso', `Base de datos conectada · ${estado.total} ejercicios`],
  }
  const [punto, texto] = estilos[estado.tipo]

  return (
    <div className="flex items-center gap-2 text-xs text-suave">
      <span className={`h-2 w-2 rounded-full ${punto}`} />
      {texto}
    </div>
  )
}

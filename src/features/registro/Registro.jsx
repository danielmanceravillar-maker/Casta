import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import Cargando from '../../components/Cargando.jsx'
import Marca from '../../components/Marca.jsx'
import PasoConsentimiento from './PasoConsentimiento.jsx'
import PasoDatos from './PasoDatos.jsx'
import PasoEntreno from './PasoEntreno.jsx'
import PasoObjetivos from './PasoObjetivos.jsx'
import PasoTest from './PasoTest.jsx'
import PasoResultado from './PasoResultado.jsx'

// Registro inicial en 6 pasos. Hasta completarlo no se entra en la app.
const PASOS = [PasoConsentimiento, PasoDatos, PasoEntreno, PasoObjetivos, PasoTest, PasoResultado]

export default function Registro({ children }) {
  const { usuario } = useAuth()
  const [perfil, setPerfil] = useState(null)
  const [paso, setPaso] = useState(0)
  const [error, setError] = useState(null)
  const [resultado, setResultado] = useState(null) // datos del test para la pantalla final

  useEffect(() => {
    supabase.from('perfiles').select('*').eq('id', usuario.id).single().then(({ data, error }) => {
      if (error) return setError(`No se pudo leer tu perfil: ${error.message}`)
      setPerfil(data)
      if (data.consentimiento_salud_en && data.alias) setPaso(1) // ya aceptó: empieza por sus datos
    })
  }, [usuario.id])

  // Guarda cambios en el perfil y avanza al paso siguiente
  async function guardar(cambios) {
    const { data, error } = await supabase.from('perfiles').update(cambios).eq('id', usuario.id).select().single()
    if (error) return traducir(error.message)
    setPerfil(data)
    setPaso((p) => p + 1)
    return null
  }

  if (error) return <p className="p-6 text-sm text-baja">{error}</p>
  if (!perfil) return <Cargando />
  if (perfil.registro_completo) return children

  const Paso = PASOS[paso]
  return (
    <div className="mx-auto min-h-dvh w-full max-w-md px-6 pb-12 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2.5"><Marca tam={28} /><span className="texto-oro font-titulo text-base font-extrabold tracking-[0.3em]">CASTA</span></span>
        <span className="pildora bg-white/5 text-suave"><span className="text-oro">{paso + 1}</span>/{PASOS.length}</span>
      </div>
      <div className="mt-4 flex gap-1.5">
        {PASOS.map((_, n) => <span key={n} className={`h-1 flex-1 rounded-full transition-all duration-500 ${n <= paso ? 'bg-oro' : 'bg-white/10'}`} />)}
      </div>
      <div className="mt-8 animar-entrada" key={paso}>
        <Paso
          perfil={perfil}
          guardar={guardar}
          atras={paso > 1 ? () => setPaso(paso - 1) : null}
          siguiente={() => setPaso(paso + 1)}
          resultado={resultado}
          setResultado={setResultado}
          terminar={(p) => setPerfil(p)}
        />
      </div>
    </div>
  )
}

export function traducir(mensaje = '') {
  if (mensaje.includes('perfiles_alias_key')) return 'Ese alias ya lo tiene otra persona. Prueba con otro.'
  if (mensaje.includes('alias_check')) return 'El alias debe tener de 3 a 20 letras, números, puntos o guiones.'
  return mensaje
}

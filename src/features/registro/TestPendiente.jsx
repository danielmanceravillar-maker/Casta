import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import Cargando from '../../components/Cargando.jsx'
import PasoTest from './PasoTest.jsx'
import PasoResultado from './PasoResultado.jsx'
import { traducir } from './Registro.jsx'

// /test-fuerza: el test de fuerza para quien lo dejó para después al entrar por invitación
export default function TestPendiente() {
  const { usuario } = useAuth()
  const navegar = useNavigate()
  const [perfil, setPerfil] = useState(null)
  const [paso, setPaso] = useState(0)
  const [resultado, setResultado] = useState(null)

  useEffect(() => {
    supabase.from('perfiles').select('*').eq('id', usuario.id).single().then(({ data }) => setPerfil(data))
  }, [usuario.id])

  async function guardar(cambios) {
    const { data, error } = await supabase.from('perfiles').update(cambios).eq('id', usuario.id).select().single()
    if (error) return traducir(error.message)
    setPerfil(data); setPaso(1)
    return null
  }
  if (!perfil) return <Cargando />
  return (
    <div className="animar-entrada pt-2" key={paso}>
      {paso === 0
        ? <PasoTest perfil={perfil} guardar={guardar} atras={() => navegar(-1)} setResultado={setResultado} permitirAplazar={false} />
        : <PasoResultado perfil={perfil} resultado={resultado} terminar={() => navegar('/progreso', { replace: true })} />}
    </div>
  )
}

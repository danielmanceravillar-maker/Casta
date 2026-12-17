import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from './AuthProvider.jsx'
import Boton from '../../components/Boton.jsx'
import Cargando from '../../components/Cargando.jsx'

// RGPD: antes de usar la app, el usuario da su consentimiento explícito
// para tratar datos de salud (peso, altura, sexo). Se guarda la fecha en su perfil.
export default function Consentimiento({ children }) {
  const { usuario } = useAuth()
  const [estado, setEstado] = useState('cargando') // cargando | pendiente | ok
  const [error, setError] = useState(null)
  const [marcas, setMarcas] = useState({ terminos: false, salud: false, edad: false })

  useEffect(() => {
    supabase.from('perfiles').select('consentimiento_salud_en').eq('id', usuario.id).single()
      .then(({ data, error }) => {
        if (error) setError(`No se pudo leer tu perfil: ${error.message}`)
        setEstado(data?.consentimiento_salud_en ? 'ok' : 'pendiente')
      })
  }, [usuario.id])

  async function aceptar() {
    const ahora = new Date().toISOString()
    const { error } = await supabase.from('perfiles')
      .update({ consentimiento_salud_en: ahora, terminos_aceptados_en: ahora })
      .eq('id', usuario.id)
    if (error) setError(`No se pudo guardar: ${error.message}`)
    else setEstado('ok')
  }

  if (estado === 'cargando') return <Cargando />
  if (estado === 'ok') return children

  const todo = marcas.terminos && marcas.salud && marcas.edad
  const casilla = (clave) => ({ checked: marcas[clave], onChange: (v) => setMarcas({ ...marcas, [clave]: v }) })

  return (
    <div className="mx-auto flex min-h-full max-w-sm flex-col justify-center gap-4 px-6 py-10 animar-entrada">
      <h1 className="font-titulo text-2xl font-semibold">Antes de empezar</h1>
      <p className="text-sm text-suave">Tus datos son tuyos. Necesitamos tu permiso para guardarlos.</p>
      <Casilla {...casilla('edad')}>Tengo 14 años o más.</Casilla>
      <Casilla {...casilla('terminos')}>
        Acepto los <Link to="/terminos" className="text-oro underline">términos</Link> y
        la <Link to="/privacidad" className="text-oro underline">política de privacidad</Link>.
      </Casilla>
      <Casilla {...casilla('salud')}>
        Doy mi consentimiento explícito para que CASTA guarde mis datos de salud (sexo, peso, altura y medidas)
        para calcular mi progreso. Puedo retirarlo y borrar mi cuenta cuando quiera.
      </Casilla>
      <Boton disabled={!todo} onClick={aceptar}>Aceptar y continuar</Boton>
      {error && <p className="text-sm text-baja">{error}</p>}
    </div>
  )
}

function Casilla({ checked, onChange, children }) {
  return (
    <label className="flex gap-3 rounded-xl border border-borde bg-tarjeta p-4 text-sm">
      <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[#D9B56A]" checked={checked}
        onChange={(e) => onChange(e.target.checked)} />
      <span className="text-suave">{children}</span>
    </label>
  )
}

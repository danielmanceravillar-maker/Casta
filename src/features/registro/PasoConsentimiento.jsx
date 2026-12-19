import { useState } from 'react'
import { Link } from 'react-router-dom'
import { REGLAS } from '../../config/features.js'
import Campo from '../../components/Campo.jsx'
import Opciones from '../../components/Opciones.jsx'
import Pie from './Pie.jsx'

// Paso 1 · RGPD: consentimiento explícito, edad mínima, alias y visibilidad
export default function PasoConsentimiento({ perfil, guardar }) {
  const [marcas, setMarcas] = useState({ edad: false, terminos: false, salud: false })
  const [alias, setAlias] = useState(perfil.alias ?? '')
  const [visibilidad, setVisibilidad] = useState(perfil.visibilidad ?? 'privado')
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)

  const aliasValido = /^[A-Za-z0-9_.ñÑ-]{3,20}$/.test(alias)
  const todo = marcas.edad && marcas.terminos && marcas.salud && aliasValido

  async function enviar(e) {
    e.preventDefault()
    setEnviando(true)
    const ahora = new Date().toISOString()
    setError(await guardar({ alias, visibilidad, consentimiento_salud_en: ahora, terminos_aceptados_en: ahora }))
    setEnviando(false)
  }

  const casilla = (clave) => ({ checked: marcas[clave], onChange: (v) => setMarcas({ ...marcas, [clave]: v }) })

  return (
    <form onSubmit={enviar} className="space-y-5">
      <div>
        <h1 className="font-titulo text-[30px] font-bold leading-tight">Antes de empezar</h1>
        <p className="mt-1 text-sm text-suave">Tus datos son tuyos. Necesitamos tu permiso para guardarlos.</p>
      </div>

      <Campo etiqueta="Tu alias (así te verán tus amigos)" value={alias} maxLength={20}
        onChange={(e) => setAlias(e.target.value.trim())} placeholder="ej. dani_fit" />
      {alias && !aliasValido && <p className="-mt-3 text-xs text-baja">De 3 a 20 caracteres: letras, números, puntos, guiones o _</p>}

      <Opciones etiqueta="¿Quieres aparecer en los rankings públicos de gimnasios?" valor={visibilidad} onCambio={setVisibilidad}
        opciones={[
          { valor: 'alias', texto: 'Sí, con mi alias', detalle: 'Nunca se muestra tu peso ni tus medidas' },
          { valor: 'privado', texto: 'No, en privado', detalle: 'Solo te ven tus amigos de liga' },
        ]} />

      <div className="space-y-2">
        <Casilla {...casilla('edad')}>Tengo {REGLAS.edadMinima} años o más.</Casilla>
        <Casilla {...casilla('terminos')}>
          Acepto los <Link to="/terminos" className="text-oro underline">términos</Link> y
          la <Link to="/privacidad" className="text-oro underline">política de privacidad</Link>.
        </Casilla>
        <Casilla {...casilla('salud')}>
          Doy mi consentimiento explícito para que CASTA guarde mis datos de salud (sexo, edad, peso, altura y medidas)
          para calcular mi progreso. Puedo retirarlo y borrar mi cuenta cuando quiera.
        </Casilla>
      </div>

      <Pie puedeSeguir={todo} enviando={enviando} texto="Aceptar y continuar" error={error} />
    </form>
  )
}

function Casilla({ checked, onChange, children }) {
  return (
    <label className="flex gap-3 rounded-xl border border-borde bg-tarjeta p-4 text-sm">
      <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-oro)]" checked={checked}
        onChange={(e) => onChange(e.target.checked)} />
      <span className="text-suave">{children}</span>
    </label>
  )
}

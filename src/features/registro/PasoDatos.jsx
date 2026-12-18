import { useState } from 'react'
import { REGLAS } from '../../config/features.js'
import { calcularEdad } from '../../lib/calculos/nutricion.js'
import Campo from '../../components/Campo.jsx'
import Opciones from '../../components/Opciones.jsx'
import Pie from './Pie.jsx'

// Paso 2 · Datos físicos: sexo, fecha de nacimiento, altura y peso
export default function PasoDatos({ perfil, guardar, atras }) {
  const [sexo, setSexo] = useState(perfil.sexo)
  const [nacimiento, setNacimiento] = useState(perfil.fecha_nacimiento ?? '')
  const [altura, setAltura] = useState(perfil.altura_cm ?? '')
  const [peso, setPeso] = useState(perfil.peso_kg ?? '')
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)

  const edad = nacimiento ? calcularEdad(nacimiento) : null
  const hoy = new Date()
  const maxFecha = new Date(hoy.getFullYear() - REGLAS.edadMinima, hoy.getMonth(), hoy.getDate()).toISOString().slice(0, 10)

  function validar() {
    if (!sexo) return 'Elige tu sexo.'
    if (edad === null) return 'Indica tu fecha de nacimiento.'
    if (edad < REGLAS.edadMinima) return `Debes tener al menos ${REGLAS.edadMinima} años para usar CASTA.`
    if (edad > 100) return 'Revisa tu fecha de nacimiento.'
    if (!(altura >= 100 && altura <= 250)) return 'La altura debe estar entre 100 y 250 cm.'
    if (!(peso >= 30 && peso <= 300)) return 'El peso debe estar entre 30 y 300 kg.'
    return null
  }

  async function enviar(e) {
    e.preventDefault()
    const fallo = validar()
    if (fallo) return setError(fallo)
    setEnviando(true)
    setError(await guardar({ sexo, fecha_nacimiento: nacimiento, altura_cm: Number(altura), peso_kg: Number(peso) }))
    setEnviando(false)
  }

  return (
    <form onSubmit={enviar} className="space-y-5">
      <div>
        <h1 className="font-titulo text-[30px] font-bold leading-tight">Cuéntanos sobre ti</h1>
        <p className="mt-1 text-sm text-suave">Lo usamos para compararte de forma justa. Nadie más lo verá.</p>
      </div>
      <Opciones etiqueta="Sexo" valor={sexo} onCambio={setSexo}
        opciones={[{ valor: 'hombre', texto: 'Hombre' }, { valor: 'mujer', texto: 'Mujer' }]} />
      <Campo etiqueta={`Fecha de nacimiento${edad !== null && edad >= 0 ? ` · ${edad} años` : ''}`} type="date"
        max={maxFecha} min="1920-01-01" value={nacimiento} onChange={(e) => setNacimiento(e.target.value)} />
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Altura (cm)" type="number" inputMode="decimal" min="100" max="250" step="0.5"
          value={altura} onChange={(e) => setAltura(e.target.value)} placeholder="175" />
        <Campo etiqueta="Peso (kg)" type="number" inputMode="decimal" min="30" max="300" step="0.1"
          value={peso} onChange={(e) => setPeso(e.target.value)} placeholder="75" />
      </div>
      <Pie atras={atras} enviando={enviando} error={error} />
    </form>
  )
}

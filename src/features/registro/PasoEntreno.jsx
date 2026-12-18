import { useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import Campo from '../../components/Campo.jsx'
import Opciones from '../../components/Opciones.jsx'
import Pie from './Pie.jsx'

// Paso 3 · Nivel, objetivo, días de entreno y gimnasio (opcional)
export default function PasoEntreno({ perfil, guardar, atras }) {
  const [nivel, setNivel] = useState(perfil.nivel)
  const [objetivo, setObjetivo] = useState(perfil.objetivo)
  const [dias, setDias] = useState(perfil.dias_entreno_semana ?? 3)
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    if (!nivel || !objetivo) return setError('Elige tu nivel y tu objetivo.')
    setEnviando(true)
    setError(null)
    // Gimnasio opcional: se une con el código o QR del gimnasio
    if (codigo.trim()) {
      const { error } = await supabase.rpc('unirse_gimnasio', { p_codigo: codigo.trim() })
      if (error) {
        setEnviando(false)
        return setError(`${error.message}. Puedes dejarlo vacío y unirte más tarde.`)
      }
    }
    setError(await guardar({ nivel, objetivo, dias_entreno_semana: dias }))
    setEnviando(false)
  }

  return (
    <form onSubmit={enviar} className="space-y-6">
      <div>
        <h1 className="font-titulo text-[30px] font-bold leading-tight">Tu entrenamiento</h1>
        <p className="mt-1 text-sm text-suave">Así ajustamos tu puntuación para que compitas en igualdad.</p>
      </div>
      <Opciones etiqueta="Experiencia entrenando" valor={nivel} onCambio={setNivel} columnas={1}
        opciones={[
          { valor: 'principiante', texto: 'Principiante', detalle: 'Menos de 1 año' },
          { valor: 'intermedio', texto: 'Intermedio', detalle: 'Entre 1 y 3 años' },
          { valor: 'avanzado', texto: 'Avanzado', detalle: 'Más de 3 años' },
        ]} />
      <Opciones etiqueta="Tu objetivo" valor={objetivo} onCambio={setObjetivo} columnas={1}
        opciones={[
          { valor: 'ganar_musculo', texto: 'Ganar músculo' },
          { valor: 'perder_grasa', texto: 'Perder grasa' },
          { valor: 'mantenimiento', texto: 'Mantenerme' },
        ]} />
      <div>
        <span className="mb-2 block text-xs font-medium text-suave">Días de entreno por semana</span>
        <div className="grid grid-cols-7 gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7].map((d) => (
            <button key={d} type="button" onClick={() => setDias(d)}
              className={`rounded-xl border py-3 font-titulo text-lg font-semibold transition ${
                d === dias ? 'border-oro bg-oro/10 text-oro' : 'border-borde bg-tarjeta text-suave'}`}>{d}</button>
          ))}
        </div>
      </div>
      <Campo etiqueta="Código de tu gimnasio (opcional)" value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())}
        placeholder="Te lo da tu gimnasio. Puedes dejarlo vacío" />
      <Pie atras={atras} enviando={enviando} error={error} />
    </form>
  )
}

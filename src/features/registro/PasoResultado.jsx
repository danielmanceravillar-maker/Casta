import { useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import { etiquetaFuerza } from '../../lib/calculos/fuerza.js'
import Boton from '../../components/Boton.jsx'

// Paso 6 · Resultado del test y entrada a la app
export default function PasoResultado({ perfil, resultado, terminar }) {
  const { usuario } = useAuth()
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)

  async function entrar() {
    setEnviando(true)
    const { data, error } = await supabase.from('perfiles').update({ registro_completo: true }).eq('id', usuario.id).select().single()
    if (error) { setError(error.message); setEnviando(false) } else terminar(data)
  }

  const fr = resultado?.fuerzaRelativa ?? Number(perfil.fuerza_relativa_base ?? 0)
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-titulo text-2xl font-semibold">¡Listo, {perfil.alias}!</h1>
        <p className="mt-1 text-sm text-suave">Este es tu punto de partida. A partir de aquí, compites contra ti.</p>
      </div>

      <div className="rounded-2xl border border-oro/40 bg-tarjeta p-6 text-center">
        <p className="text-xs uppercase tracking-widest text-suave">Fuerza relativa</p>
        <p className="mt-2 font-titulo text-6xl font-bold text-oro">{Math.round(fr)}</p>
        <p className="mt-1 text-sm text-texto">{etiquetaFuerza(fr)}</p>
        <p className="mt-3 text-xs text-suave">Tiene en cuenta tu peso corporal y tu sexo, así puedes compararte con cualquiera.</p>
      </div>

      {resultado && (
        <div className="rounded-2xl border border-borde bg-tarjeta p-5">
          <p className="mb-3 text-xs uppercase tracking-widest text-suave">Máximos estimados</p>
          <ul className="space-y-2 text-sm">
            {resultado.ejercicios.map((ej) => (
              <li key={ej.clave} className="flex justify-between"><span>{ej.nombre}</span>
                <b className="font-titulo">{resultado.rms[ej.clave]} kg</b></li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Dato titulo="Calorías / día" valor={perfil.objetivo_kcal} unidad="kcal" />
        <Dato titulo="Proteínas / día" valor={perfil.objetivo_proteina_g} unidad="g" />
      </div>

      {error && <p className="text-sm text-baja">{error}</p>}
      <Boton onClick={entrar} disabled={enviando}>{enviando ? 'Un momento…' : 'Entrar en CASTA'}</Boton>
    </div>
  )
}

function Dato({ titulo, valor, unidad }) {
  return (
    <div className="rounded-2xl border border-borde bg-tarjeta p-4">
      <p className="text-[11px] uppercase tracking-widest text-suave">{titulo}</p>
      <p className="mt-1 font-titulo text-2xl font-bold">{valor}<span className="ml-1 text-sm text-suave">{unidad}</span></p>
    </div>
  )
}

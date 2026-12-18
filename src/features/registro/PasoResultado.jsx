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
        <h1 className="font-titulo text-[30px] font-bold leading-tight">¡Listo, {perfil.alias}!</h1>
        <p className="mt-1 text-sm text-suave">Este es tu punto de partida. A partir de aquí, compites contra ti.</p>
      </div>

      <div className="card-oro destello relative overflow-hidden p-6 text-center celebracion">
        <p className="eyebrow">Fuerza relativa</p>
        <p className="cifra texto-oro mt-3 text-[76px]">{Math.round(fr)}</p>
        <p className="pildora mt-2 bg-oro/12 text-oro">{etiquetaFuerza(fr)}</p>
        <p className="mt-3 text-xs text-suave">Tiene en cuenta tu peso corporal y tu sexo, así puedes compararte con cualquiera.</p>
      </div>

      {resultado && (
        <div className="card p-5">
          <p className="mb-3 eyebrow">Máximos estimados</p>
          <ul className="space-y-2 text-sm">
            {resultado.ejercicios.map((ej) => (
              <li key={ej.clave} className="flex justify-between"><span>{ej.nombre}</span>
                <b className="cifra text-base">{resultado.rms[ej.clave]} kg</b></li>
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
    <div className="card p-4">
      <p className="eyebrow">{titulo}</p>
      <p className="cifra mt-2 text-[28px]">{valor}<span className="ml-1 text-sm font-normal tracking-normal text-suave">{unidad}</span></p>
    </div>
  )
}

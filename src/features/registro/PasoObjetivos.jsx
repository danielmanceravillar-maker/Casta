import { useMemo, useState } from 'react'
import { objetivoDiario, calcularEdad } from '../../lib/calculos/nutricion.js'
import Pie from './Pie.jsx'

// Paso 4 · Objetivo diario de calorías y proteínas (calculado y editable con límites seguros)
export default function PasoObjetivos({ perfil, guardar, atras }) {
  const calculo = useMemo(() => objetivoDiario({
    sexo: perfil.sexo,
    pesoKg: Number(perfil.peso_kg),
    alturaCm: Number(perfil.altura_cm),
    edad: calcularEdad(perfil.fecha_nacimiento),
    diasEntreno: perfil.dias_entreno_semana,
    objetivo: perfil.objetivo,
  }), [perfil])

  const [kcal, setKcal] = useState(calculo.kcal)
  const [proteina, setProteina] = useState(calculo.proteina)
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setEnviando(true)
    setError(await guardar({ objetivo_kcal: kcal, objetivo_proteina_g: proteina }))
    setEnviando(false)
  }

  return (
    <form onSubmit={enviar} className="space-y-6">
      <div>
        <h1 className="font-titulo text-2xl font-semibold">Tu objetivo diario</h1>
        <p className="mt-1 text-sm text-suave">Lo hemos calculado por ti. Puedes ajustarlo dentro de unos límites seguros.</p>
      </div>
      {calculo.aviso && <p className="rounded-xl border border-oro/40 p-3 text-sm text-oro">{calculo.aviso}</p>}

      <Deslizador titulo="Calorías" unidad="kcal" valor={kcal} onCambio={setKcal}
        min={calculo.kcalMin} max={Math.max(calculo.kcalMin + 500, Math.min(calculo.kcalMax, calculo.kcal + 1000))} paso={50}
        recomendado={calculo.kcal} />
      <Deslizador titulo="Proteínas" unidad="g" valor={proteina} onCambio={setProteina}
        min={calculo.proteinaMin} max={calculo.proteinaMax} paso={5} recomendado={calculo.proteina} />

      <p className="text-xs leading-relaxed text-suave">
        El mínimo de calorías ({calculo.kcalMin} kcal) está fijado para cuidar tu salud y no se puede bajar.
        CASTA no sustituye a un profesional de la nutrición.
      </p>
      <Pie atras={atras} enviando={enviando} error={error} />
    </form>
  )
}

function Deslizador({ titulo, unidad, valor, onCambio, min, max, paso, recomendado }) {
  return (
    <div className="rounded-2xl border border-borde bg-tarjeta p-5">
      <div className="flex items-baseline justify-between">
        <span className="text-xs font-medium uppercase tracking-widest text-suave">{titulo}</span>
        {valor !== recomendado && (
          <button type="button" className="text-xs text-oro" onClick={() => onCambio(recomendado)}>Volver a {recomendado}</button>
        )}
      </div>
      <p className="mt-2 font-titulo text-4xl font-bold text-oro">{valor}<span className="ml-1 text-lg text-suave">{unidad}</span></p>
      <input type="range" className="mt-4 w-full accent-[#D9B56A]" min={min} max={max} step={paso} value={valor}
        onChange={(e) => onCambio(Number(e.target.value))} />
      <div className="flex justify-between text-[11px] text-suave"><span>{min}</span><span>{max}</span></div>
    </div>
  )
}

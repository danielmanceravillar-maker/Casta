import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import { etiquetaFuerza } from '../../lib/calculos/fuerza.js'
import Tarjeta from '../../components/Tarjeta.jsx'

// Resumen del registro inicial: fuerza relativa, máximos estimados y objetivos diarios
export default function PuntoPartida() {
  const { usuario } = useAuth()
  const [perfil, setPerfil] = useState(null)
  const [tests, setTests] = useState([])

  useEffect(() => {
    supabase.from('perfiles').select('alias, fuerza_relativa_base, objetivo_kcal, objetivo_proteina_g').eq('id', usuario.id).single()
      .then(({ data }) => setPerfil(data))
    supabase.from('tests_fuerza').select('rm_estimado, creado_en, ejercicios(nombre)').order('creado_en')
      .then(({ data }) => setTests(data ?? []))
  }, [usuario.id])

  if (!perfil) return null
  const fr = Number(perfil.fuerza_relativa_base ?? 0)
  return (
    <>
      <Tarjeta className="mt-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-suave">Fuerza relativa</p>
            <p className="mt-1 font-titulo text-4xl font-bold text-oro">{Math.round(fr)}</p>
          </div>
          <span className="rounded-full bg-oro/15 px-3 py-1 text-xs font-semibold text-oro">{etiquetaFuerza(fr)}</span>
        </div>
        {tests.length > 0 && (
          <ul className="mt-4 space-y-1.5 border-t border-borde pt-4 text-sm">
            {tests.map((t, i) => (
              <li key={i} className="flex justify-between text-suave">
                <span>{t.ejercicios?.nombre}</span><b className="font-titulo text-texto">{Number(t.rm_estimado).toFixed(1)} kg</b>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Tarjeta><p className="text-[11px] uppercase tracking-widest text-suave">Calorías / día</p>
          <p className="mt-1 font-titulo text-2xl font-bold">{perfil.objetivo_kcal}<span className="ml-1 text-sm text-suave">kcal</span></p></Tarjeta>
        <Tarjeta><p className="text-[11px] uppercase tracking-widest text-suave">Proteínas / día</p>
          <p className="mt-1 font-titulo text-2xl font-bold">{perfil.objetivo_proteina_g}<span className="ml-1 text-sm text-suave">g</span></p></Tarjeta>
      </div>
    </>
  )
}

import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Cargando from '../../components/Cargando.jsx'
import { useProgreso } from './useProgreso.js'
import { iconoLogro } from './iconos.js'
import PestanaResumen from './PestanaResumen.jsx'
import PestanaFuerza from './PestanaFuerza.jsx'
import PestanaCuerpo from './PestanaCuerpo.jsx'
import PestanaActividad from './PestanaActividad.jsx'
import PestanaLogros from './PestanaLogros.jsx'
import Nutricion from '../nutricion/Nutricion.jsx'
import { FEATURES } from '../../config/features.js'

const PESTANAS = [
  ['resumen', 'Resumen', PestanaResumen], ['fuerza', 'Fuerza', PestanaFuerza],
  ...(FEATURES.nutricion ? [['nutricion', 'Nutrición', Nutricion]] : []),
  ['cuerpo', 'Cuerpo', PestanaCuerpo], ['actividad', 'Actividad', PestanaActividad], ['logros', 'Logros', PestanaLogros],
]

export default function MiProgreso() {
  const { datos, error, recargar, nuevosLogros, limpiarLogros } = useProgreso()
  const [params] = useSearchParams()
  const [pestana, setPestana] = useState(() => {
    const t = params.get('tab')
    return PESTANAS.some(([k]) => k === t) ? t : 'resumen'
  })

  if (error) return <p className="text-sm text-baja">{error}</p>
  if (!datos) return <Cargando />
  const Contenido = PESTANAS.find(([k]) => k === pestana)[2]

  return (
    <>
      <div className="mb-4 animar-entrada">
        <h1 className="font-titulo text-3xl font-bold">Hola, {datos.perfil.alias}</h1>
        <p className="mt-1 text-sm text-suave">Compite contra tu yo de ayer.</p>
      </div>

      <nav className="sticky top-0 z-10 -mx-5 mb-4 flex gap-1 overflow-x-auto bg-fondo/95 px-5 py-2 backdrop-blur">
        {PESTANAS.map(([k, t]) => (
          <button key={k} onClick={() => setPestana(k)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${pestana === k ? 'bg-oro text-fondo' : 'text-suave'}`}>{t}</button>
        ))}
      </nav>

      <div key={pestana} className="animar-entrada"><Contenido datos={datos} recargar={recargar} irA={setPestana} /></div>

      {nuevosLogros.length > 0 && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/75 p-6 backdrop-blur-sm" onClick={limpiarLogros}>
          <div className="celebracion w-full max-w-xs rounded-3xl border border-oro/50 bg-tarjeta p-6 text-center">
            <p className="text-xs uppercase tracking-widest text-oro">{nuevosLogros.length > 1 ? 'Logros desbloqueados' : 'Logro desbloqueado'}</p>
            <div className="mt-4 space-y-4">
              {nuevosLogros.map((l) => { const I = iconoLogro(l.icono); return (
                <div key={l.id}>
                  <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-oro/15 text-oro"><I size={30} /></span>
                  <p className="mt-2 font-titulo text-xl font-semibold">{l.nombre}</p>
                  <p className="text-sm text-suave">{l.descripcion}</p>
                </div>) })}
            </div>
            <button className="mt-6 w-full rounded-xl bg-oro py-3 text-sm font-semibold text-fondo">¡Vamos!</button>
          </div>
        </div>
      )}
    </>
  )
}

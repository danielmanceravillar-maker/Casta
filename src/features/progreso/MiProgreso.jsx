import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Cargando from '../../components/Cargando.jsx'
import Pestanas from '../../components/Pestanas.jsx'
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
      <div className="mb-5 animar-entrada">
        <p className="eyebrow text-oro/80">{saludo()}</p>
        <h1 className="mt-1.5 font-titulo text-[34px] font-bold leading-[1.05]">{datos.perfil.alias}</h1>
        <p className="mt-2 text-sm text-suave">Tu único rival es quien eras ayer.</p>
      </div>

      <div className="sticky top-[60px] z-10 -mx-5 mb-5 bg-gradient-to-b from-fondo via-fondo/95 to-fondo/0 px-5 pb-3 pt-1">
        <Pestanas desplazable valor={pestana} onCambio={setPestana} opciones={PESTANAS.map(([k, t]) => ({ valor: k, texto: t }))} />
      </div>

      <div key={pestana} className="animar-entrada"><Contenido datos={datos} recargar={recargar} irA={setPestana} /></div>

      {nuevosLogros.length > 0 && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/75 p-6 backdrop-blur-sm" onClick={limpiarLogros}>
          <div className="celebracion card-oro w-full max-w-xs p-7 text-center">
            <p className="eyebrow text-oro">{nuevosLogros.length > 1 ? 'Logros desbloqueados' : 'Logro desbloqueado'}</p>
            <div className="mt-4 space-y-4">
              {nuevosLogros.map((l) => { const I = iconoLogro(l.icono); return (
                <div key={l.id}>
                  <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-oro/15 text-oro"><I size={30} /></span>
                  <p className="mt-2 font-titulo text-xl font-semibold">{l.nombre}</p>
                  <p className="text-sm text-suave">{l.descripcion}</p>
                </div>) })}
            </div>
            <button className="mt-7 h-12 w-full rounded-xl bg-oro text-sm font-semibold text-fondo">¡Vamos!</button>
          </div>
        </div>
      )}
    </>
  )
}

function saludo() {
  const h = new Date().getHours()
  return h < 6 ? 'Buenas noches' : h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches'
}

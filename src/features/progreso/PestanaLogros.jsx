import { Lock } from 'lucide-react'
import { iconoLogro } from './iconos.js'
import { fechaCorta } from '../../components/graficas/GraficaLinea.jsx'

export default function PestanaLogros({ datos }) {
  const conseguidos = datos.logros.filter((l) => l.conseguido).length
  const orden = [...datos.logros].sort((a, b) => (b.conseguido ? 1 : 0) - (a.conseguido ? 1 : 0))
  return (
    <div>
      <div className="mb-4 rounded-2xl border border-borde bg-tarjeta p-5">
        <p className="text-xs uppercase tracking-widest text-suave">Logros desbloqueados</p>
        <p className="mt-1 font-titulo text-4xl font-bold"><span className="text-oro">{conseguidos}</span><span className="text-xl text-suave"> / {datos.logros.length}</span></p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-borde"><div className="h-full bg-oro transition-all duration-1000" style={{ width: `${(conseguidos / datos.logros.length) * 100}%` }} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {orden.map((l) => {
          const I = iconoLogro(l.icono)
          return (
            <div key={l.id} className={`rounded-2xl border p-4 ${l.conseguido ? 'border-oro/40 bg-gradient-to-b from-oro/10 to-tarjeta' : 'border-borde bg-tarjeta opacity-60'}`}>
              <span className={`grid h-11 w-11 place-items-center rounded-full ${l.conseguido ? 'bg-oro/20 text-oro' : 'bg-borde text-suave'}`}>
                {l.conseguido ? <I size={22} /> : <Lock size={18} />}
              </span>
              <p className="mt-3 font-titulo text-sm font-semibold">{l.nombre}</p>
              <p className="mt-0.5 text-xs text-suave">{l.descripcion}</p>
              {l.conseguido && <p className="mt-2 text-[10px] uppercase tracking-widest text-oro">{fechaCorta(l.conseguido.slice(0, 10))}</p>}
            </div>
          )
        })}
      </div>
    </div>
  )
}

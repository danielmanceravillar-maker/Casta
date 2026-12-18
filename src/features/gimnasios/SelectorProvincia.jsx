import { ChevronDown } from 'lucide-react'
import { REGLAS } from '../../config/features.js'

// Desplegable con las 52 provincias de España (Sevilla primero)
export default function SelectorProvincia({ provincias, valor, onCambio }) {
  return (
    <label className="relative block">
      <span className="mb-1 block text-xs font-medium text-suave">Provincia</span>
      <select
        value={valor}
        onChange={(e) => onCambio(Number(e.target.value))}
        className="h-12 w-full min-w-0 rounded-xl border border-borde bg-capa appearance-none pr-10 px-4 text-base text-texto outline-none focus:border-oro/70 focus:ring-4 focus:ring-oro/10"
      >
        {provincias.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nombre} {p.estado === 'activa' ? '· Activa' : `· ${p.gimnasios}/${REGLAS.gimnasiosParaActivarProvincia}`}
          </option>
        ))}
      </select>
      <ChevronDown size={18} className="pointer-events-none absolute right-3.5 bottom-[15px] text-suave" />
    </label>
  )
}

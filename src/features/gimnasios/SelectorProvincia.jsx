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
        className="w-full appearance-none rounded-xl border border-borde bg-tarjeta px-4 py-3 pr-10 text-sm text-texto outline-none focus:border-oro focus:ring-4 focus:ring-oro/10"
      >
        {provincias.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nombre} {p.estado === 'activa' ? '· Activa' : `· ${p.gimnasios}/${REGLAS.gimnasiosParaActivarProvincia}`}
          </option>
        ))}
      </select>
      <ChevronDown size={18} className="pointer-events-none absolute right-3 bottom-3.5 text-suave" />
    </label>
  )
}

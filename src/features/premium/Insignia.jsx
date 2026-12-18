import { INSIGNIAS } from '../../config/monetizacion.js'

// Insignia Premium junto al alias (solo decorativa)
export default function Insignia({ clave, className = '' }) {
  const i = INSIGNIAS.find((x) => x.clave === clave)
  if (!i) return null
  return <span title={`Insignia ${i.nombre}`} aria-label={`Insignia ${i.nombre}`} className={`ml-1 inline-block text-[0.9em] leading-none ${className}`}>{i.emoji}</span>
}

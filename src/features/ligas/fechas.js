// Fechas en hora de España (las semanas van de lunes a domingo)
import { lunesDe, sumarDias } from '../../lib/puntuacion/motor.js'

export const hoyMadrid = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date())
export const semanaActual = () => lunesDe(hoyMadrid())
export const semanaPasada = () => sumarDias(semanaActual(), -7)
export const fechaBonita = (f) => new Date(`${f}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })

export function haceCuanto(iso) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (min < 1) return 'ahora'
  if (min < 60) return `hace ${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `hace ${h} h`
  const d = Math.round(h / 24)
  return d === 1 ? 'ayer' : `hace ${d} días`
}

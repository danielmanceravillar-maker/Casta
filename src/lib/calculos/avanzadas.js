// =====================================================================
// CASTA · Estadísticas avanzadas (extra de Premium)
// Funciones puras, con tests. NO intervienen en la puntuación de ligas ni gimnasios.
// =====================================================================
import { lunesDe, volumenDe, evolucionRM, mejoraPorcentaje } from './progreso.js'

const DIA = 864e5
const dias = (a, b) => (new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / DIA
const r1 = (n) => Math.round(n * 10) / 10

/**
 * Ritmo de mejora con una recta de mínimos cuadrados sobre los últimos `ventana` días.
 * Devuelve kg/mes y % al mes respecto al valor de la recta al principio. null si hay pocos datos.
 */
export function ritmoMejora(puntos, hoy, ventana = 90) {
  const desde = new Date(new Date(`${hoy}T12:00:00`) - ventana * DIA).toISOString().slice(0, 10)
  const p = puntos.filter((x) => x.fecha >= desde && x.fecha <= hoy)
  if (p.length < 3 || dias(p[0].fecha, p[p.length - 1].fecha) < 14) return null
  const xs = p.map((x) => dias(p[0].fecha, x.fecha)), ys = p.map((x) => Number(x.valor))
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length
  let num = 0, den = 0
  xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) ** 2 })
  const pendiente = den ? num / den : 0 // kg por día
  const inicio = my - pendiente * mx
  const actual = inicio + pendiente * xs[xs.length - 1]
  return { kgMes: r1(pendiente * 30), porcentajeMes: inicio > 0 ? r1(((pendiente * 30) / inicio) * 100) : 0, actual: r1(actual), pendiente }
}

/**
 * Proyección a `diasFuturo` días siguiendo el ritmo actual.
 * Conservadora: nunca baja del valor actual y el crecimiento se limita al 15 %.
 */
export function proyeccion(ritmo, diasFuturo = 90) {
  if (!ritmo) return null
  const bruto = ritmo.actual + ritmo.pendiente * diasFuturo
  return r1(Math.min(Math.max(bruto, ritmo.actual), ritmo.actual * 1.15))
}

/** Semana (lunes) con más volumen levantado. */
export function mejorSemana(series) {
  const porSemana = {}
  for (const s of series) (porSemana[lunesDe(s.fecha)] ??= []).push(s)
  let mejor = null
  for (const [semana, ss] of Object.entries(porSemana)) {
    const v = volumenDe(ss)
    if (!mejor || v > mejor.volumen) mejor = { semana, volumen: v, series: ss.length }
  }
  return mejor
}

/** Ejercicio que más ha mejorado (en %) entre su primer dato y su mejor marca. */
export function ejercicioEstrella(series, tests) {
  const ids = [...new Set([...series, ...tests].map((x) => x.ejercicio_id))]
  let mejor = null
  for (const id of ids) {
    const pts = evolucionRM(series, tests, id)
    const m = mejoraPorcentaje(pts)
    if (pts.length >= 2 && (!mejor || m > mejor.mejora)) mejor = { id, nombre: [...series, ...tests].find((x) => x.ejercicio_id === id)?.nombre, mejora: m }
  }
  return mejor
}

/** Reparto de tus series por rango de repeticiones (en %). */
export function zonasRepeticiones(series) {
  const z = { fuerza: 0, hipertrofia: 0, resistencia: 0 }
  for (const s of series) {
    const r = Number(s.repeticiones)
    if (r <= 5) z.fuerza++; else if (r <= 12) z.hipertrofia++; else z.resistencia++
  }
  const total = series.length || 1
  return Object.fromEntries(Object.entries(z).map(([k, v]) => [k, Math.round((v / total) * 100)]))
}

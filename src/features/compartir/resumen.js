// =====================================================================
// CASTA · Resumen de la semana para la tarjeta de compartir (sin React, con tests)
// Solo datos que se pueden enseñar: alias, puesto, puntos, récords, racha y reto.
// Nunca el nombre real, el peso corporal ni datos de salud.
// =====================================================================
import { sumarDias } from '../../lib/puntuacion/motor.js'

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/** "14–20 dic" o "28 dic – 3 ene" */
export function rangoSemana(lunes) {
  const fin = sumarDias(lunes, 6)
  const [, m1, d1] = lunes.split('-').map(Number)
  const [, m2, d2] = fin.split('-').map(Number)
  return m1 === m2 ? `${d1}–${d2} ${MESES[m2 - 1]}` : `${d1} ${MESES[m1 - 1]} – ${d2} ${MESES[m2 - 1]}`
}

/**
 * fila: mi fila de puntuaciones_semanales · ligas: [{ nombre, filas }] (filas = ordenarLiga)
 * Elige la liga donde mejor quedé (y, si empato, la de más gente).
 */
export function resumenSemana({ alias, semana, fila, ligas = [], userId }) {
  const d = fila?.desglose ?? {}
  const cons = d.consistencia ?? {}
  const cumplida = (cons.sesiones ?? 0) >= (cons.objetivo ?? Infinity)
  const posiciones = ligas
    .map((l) => ({ liga: l.nombre, de: l.filas.length, puesto: l.filas.find((f) => f.user_id === userId)?.puesto }))
    .filter((p) => p.puesto && p.de >= 2)
    .sort((a, b) => a.puesto - b.puesto || b.de - a.de)
  const mejor = posiciones[0] ?? null
  return {
    alias: alias || 'atleta',
    semana,
    rango: rangoSemana(semana),
    total: fila?.total ?? 0,
    puesto: mejor?.puesto ?? null,
    de: mejor?.de ?? null,
    liga: mejor?.liga ?? null,
    records: d.bonus?.records ?? 0,
    racha: (cons.racha ?? 0) + (cumplida ? 1 : 0),
    entrenos: cons.sesiones ?? 0,
    reto: d.bonus?.reto ? { texto: d.bonus.reto.texto, cumplido: Boolean(d.bonus.reto.cumplido) } : null,
  }
}

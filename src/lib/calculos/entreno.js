// =====================================================================
// CASTA · Cálculos de entrenamiento
// =====================================================================

// Intensidad media de una sesión de pesas (MET). AJUSTABLE.
const MET_PESAS = 5.0

/** Calorías quemadas ESTIMADAS = MET × peso (kg) × horas. Siempre es una estimación. */
export function kcalEstimadas(duracionMin, pesoKg) {
  if (!(duracionMin > 0) || !(pesoKg > 0)) return 0
  return Math.round(MET_PESAS * pesoKg * (Math.min(duracionMin, 600) / 60))
}

/** Carga total de una serie (en ejercicios de peso corporal suma el peso del cuerpo). */
export const cargaTotal = (s) => Number(s.peso_kg || 0) + Number(s.peso_corporal_kg || 0)

/** Volumen = suma de carga × repeticiones. */
export function volumen(series) {
  return Math.round(series.reduce((t, s) => t + cargaTotal(s) * Number(s.repeticiones || 0), 0))
}

/** Incremento del peso al pulsar + o − según el tipo de ejercicio. */
export function pasoPeso(tipo) {
  return tipo === 'mancuerna' || tipo === 'peso_corporal' ? 1 : 2.5
}

/** Valores iniciales sugeridos para la primera serie de un ejercicio. */
export function valoresIniciales(ejercicio, ultima) {
  if (ultima) return { peso: Number(ultima.peso_kg), reps: Number(ultima.repeticiones) }
  if (ejercicio.usa_peso_corporal) return { peso: 0, reps: 8 }
  return { peso: ejercicio.tipo === 'barra' ? 20 : 10, reps: 8 }
}

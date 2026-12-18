// =====================================================================
// CASTA · Cálculos de fuerza
// - 1RM estimado con la fórmula de Epley (nunca se pide probar un máximo)
// - Fuerza relativa tipo DOTS (compara personas de distinto peso y sexo)
// Todo está comentado y es ajustable. Tests en fuerza.test.js
// =====================================================================

export const REPS_MIN = 3
export const REPS_MAX = 10

/** Epley: 1RM = carga × (1 + repeticiones / 30). Redondeado a 0,5 kg. */
export function epley(cargaKg, repeticiones) {
  if (!(cargaKg > 0) || !(repeticiones > 0)) return 0
  return redondear(cargaKg * (1 + repeticiones / 30), 0.5)
}

// Coeficientes oficiales de la fórmula DOTS (powerlifting)
const DOTS = {
  hombre: { a: -307.75076, b: 24.0900756, c: -0.1918759221, d: 0.0007391293, e: -0.000001093, min: 40, max: 210 },
  mujer: { a: -57.96288, b: 13.6175032, c: -0.1126655495, d: 0.0005158568, e: -0.0000010706, min: 40, max: 150 },
}

/** Multiplicador DOTS: cuánto "vale" cada kg levantado según peso corporal y sexo. */
export function factorDots(pesoCorporalKg, sexo) {
  const k = DOTS[sexo]
  if (!k || !(pesoCorporalKg > 0)) return 0
  const p = Math.min(Math.max(pesoCorporalKg, k.min), k.max)
  const denominador = k.a + k.b * p + k.c * p ** 2 + k.d * p ** 3 + k.e * p ** 4
  return 500 / denominador
}

// Ejercicios del test. "parte" = peso aproximado de ese ejercicio dentro de un
// total de sentadilla + banca + peso muerto. Sirve para estimar un "total
// equivalente" aunque el usuario no haga los tres básicos. AJUSTABLE.
// "topeRelativo" = máximo creíble de 1RM respecto al peso corporal (antitrampas).
export const EJERCICIOS_TEST = [
  { clave: 'sentadilla', ejercicioId: 1, nombre: 'Sentadilla con barra', parte: 0.36, topeRelativo: 3.5 },
  { clave: 'banca', ejercicioId: 2, nombre: 'Press de banca', parte: 0.24, topeRelativo: 2.5 },
  { clave: 'muerto', ejercicioId: 3, nombre: 'Peso muerto', parte: 0.40, topeRelativo: 4.0 },
  { clave: 'militar', ejercicioId: 4, nombre: 'Press militar', parte: 0.16, topeRelativo: 1.7 },
  // Quinto ejercicio: dominadas O remo (el usuario elige uno)
  { clave: 'dominadas', ejercicioId: 5, nombre: 'Dominadas', parte: 0.25, topeRelativo: 2.2, pesoCorporal: true },
  { clave: 'remo', ejercicioId: 6, nombre: 'Remo con barra', parte: 0.19, topeRelativo: 2.2 },
]
const TOPE_MUJER = 0.8 // los topes se reducen un 20 % para mujeres

/** Calcula el 1RM de una serie. En dominadas suma el peso corporal al lastre. */
export function rmDeSerie(ejercicio, { carga = 0, repeticiones }, pesoCorporalKg) {
  const total = ejercicio.pesoCorporal ? pesoCorporalKg + (Number(carga) || 0) : Number(carga)
  return epley(total, Number(repeticiones))
}

/** Comprueba que una serie es válida y creíble. Devuelve un texto de error o null. */
export function validarSerie(ejercicio, serie, pesoCorporalKg, sexo) {
  const reps = Number(serie.repeticiones)
  const carga = Number(serie.carga)
  if (!Number.isInteger(reps) || reps < REPS_MIN || reps > REPS_MAX)
    return `Las repeticiones deben estar entre ${REPS_MIN} y ${REPS_MAX}.`
  if (!ejercicio.pesoCorporal && !(carga > 0)) return 'Indica el peso que levantaste.'
  if (carga < 0) return 'El peso no puede ser negativo.'
  const rm = rmDeSerie(ejercicio, serie, pesoCorporalKg)
  const tope = ejercicio.topeRelativo * (sexo === 'mujer' ? TOPE_MUJER : 1) * pesoCorporalKg
  if (rm > tope) return 'Ese dato parece demasiado alto. Revísalo.'
  return null
}

/**
 * Fuerza relativa CASTA (tipo DOTS).
 * 1) Con cada 1RM se estima un "total equivalente" (1RM / parte).
 * 2) Se hace la media de esos totales.
 * 3) Se multiplica por el factor DOTS del usuario.
 * Resultado orientativo: ~150-250 principiante, ~250-350 intermedio, 350+ avanzado.
 * @param rms objeto { clave: 1RM }
 */
export function fuerzaRelativa(rms, pesoCorporalKg, sexo) {
  const totales = EJERCICIOS_TEST
    .filter((e) => rms[e.clave] > 0)
    .map((e) => rms[e.clave] / e.parte)
  if (totales.length === 0) return 0
  const totalEquivalente = totales.reduce((a, b) => a + b, 0) / totales.length
  return Math.round(totalEquivalente * factorDots(pesoCorporalKg, sexo) * 10) / 10
}

function redondear(valor, paso) {
  return Math.round(valor / paso) * paso
}

/** Texto orientativo para la fuerza relativa. AJUSTABLE. */
export function etiquetaFuerza(fr) {
  if (fr >= 450) return 'Élite'
  if (fr >= 350) return 'Avanzado'
  if (fr >= 250) return 'Intermedio'
  if (fr >= 150) return 'En progreso'
  return 'Empezando'
}

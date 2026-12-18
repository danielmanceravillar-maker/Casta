// =====================================================================
// CASTA · Objetivo diario de calorías y proteínas
// Fórmula de Mifflin-St Jeor + nivel de actividad + objetivo.
// LÍMITES SEGUROS: nunca se proponen objetivos peligrosamente bajos.
// La app no sustituye a un profesional de la nutrición.
// =====================================================================

// Mínimos absolutos de calorías (no se pueden bajar ni editando)
export const KCAL_MIN = { hombre: 1500, mujer: 1200 }
export const KCAL_MAX = 6000

// Ajuste según el objetivo (AJUSTABLE)
const AJUSTE_OBJETIVO = { ganar_musculo: 1.10, perder_grasa: 0.85, mantenimiento: 1.0 }
// Proteína en gramos por kg de peso corporal (AJUSTABLE)
const PROTEINA_G_KG = { ganar_musculo: 1.8, perder_grasa: 2.0, mantenimiento: 1.6 }
export const PROTEINA_G_KG_MIN = 0.8
export const PROTEINA_G_KG_MAX = 2.5

/** Edad en años a partir de la fecha de nacimiento (YYYY-MM-DD). */
export function calcularEdad(fechaNacimiento, hoy = new Date()) {
  const n = new Date(fechaNacimiento)
  if (Number.isNaN(n.getTime())) return null
  let edad = hoy.getFullYear() - n.getFullYear()
  const m = hoy.getMonth() - n.getMonth()
  if (m < 0 || (m === 0 && hoy.getDate() < n.getDate())) edad--
  return edad
}

/** Metabolismo basal (Mifflin-St Jeor). */
export function metabolismoBasal({ sexo, pesoKg, alturaCm, edad }) {
  return 10 * pesoKg + 6.25 * alturaCm - 5 * edad + (sexo === 'hombre' ? 5 : -161)
}

/** Factor de actividad según días de entreno por semana. */
export function factorActividad(dias) {
  if (dias <= 1) return 1.3
  if (dias <= 3) return 1.45
  if (dias <= 5) return 1.6
  return 1.75
}

/** Límite inferior seguro de calorías para este usuario. */
export function kcalMinimoSeguro({ sexo, pesoKg, alturaCm, edad, diasEntreno }) {
  let minimo = Math.max(KCAL_MIN[sexo] ?? 1500, metabolismoBasal({ sexo, pesoKg, alturaCm, edad }))
  // Menores de 18: nunca por debajo de su mantenimiento
  if (edad < 18) minimo = Math.max(minimo, mantenimiento({ sexo, pesoKg, alturaCm, edad, diasEntreno }))
  return redondear50(minimo)
}

export function mantenimiento(d) {
  return metabolismoBasal(d) * factorActividad(d.diasEntreno)
}

/**
 * Objetivo diario recomendado.
 * @returns {{ kcal, proteina, kcalMin, kcalMax, proteinaMin, proteinaMax, aviso }}
 */
export function objetivoDiario({ sexo, pesoKg, alturaCm, edad, diasEntreno, objetivo }) {
  const datos = { sexo, pesoKg, alturaCm, edad, diasEntreno }
  const kcalMin = kcalMinimoSeguro(datos)
  let ajuste = AJUSTE_OBJETIVO[objetivo] ?? 1
  let aviso = null
  if (edad < 18 && ajuste < 1) {
    ajuste = 1
    aviso = 'Al ser menor de 18 años, te proponemos mantenimiento: estás en edad de crecimiento.'
  }
  const kcal = clamp(redondear50(mantenimiento(datos) * ajuste), kcalMin, KCAL_MAX)
  const proteina = Math.round(pesoKg * (PROTEINA_G_KG[objetivo] ?? 1.6))
  return {
    kcal,
    proteina,
    kcalMin,
    kcalMax: KCAL_MAX,
    proteinaMin: Math.max(30, Math.round(pesoKg * PROTEINA_G_KG_MIN)),
    proteinaMax: Math.min(400, Math.round(pesoKg * PROTEINA_G_KG_MAX)),
    aviso,
  }
}

const redondear50 = (v) => Math.round(v / 50) * 50
const clamp = (v, a, b) => Math.min(Math.max(v, a), b)

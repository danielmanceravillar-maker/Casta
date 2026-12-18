// =====================================================================
// CASTA · Cálculos de comidas (registro manual)
// Los alimentos guardan sus valores POR 100 g; aquí se calcula lo que
// suma una cantidad concreta y el resumen del día frente a tu objetivo.
// CASTA no sustituye a un profesional de la nutrición.
// =====================================================================

export const MOMENTOS = [
  { clave: 'desayuno', texto: 'Desayuno' },
  { clave: 'almuerzo', texto: 'Media mañana' },
  { clave: 'comida', texto: 'Comida' },
  { clave: 'merienda', texto: 'Merienda' },
  { clave: 'cena', texto: 'Cena' },
  { clave: 'otro', texto: 'Picoteo' },
]

// Mínimos seguros de calorías al día (iguales que en el objetivo y en la puntuación)
export const KCAL_MINIMO = { hombre: 1500, mujer: 1200 }

const r1 = (n) => Math.round(n * 10) / 10

/** Lo que aporta una cantidad (g) de un alimento con valores por 100 g. */
export function macrosDe(alimento, gramos) {
  const f = (Number(gramos) || 0) / 100
  return {
    kcal: Math.round(Number(alimento.kcal) * f),
    proteinas_g: r1(Number(alimento.proteinas) * f),
    carbohidratos_g: r1(Number(alimento.carbohidratos) * f),
    grasas_g: r1(Number(alimento.grasas) * f),
  }
}

/** Suma de una lista de entradas de comida. */
export function sumar(comidas) {
  return comidas.reduce((t, c) => ({
    kcal: t.kcal + Number(c.kcal || 0),
    proteinas_g: r1(t.proteinas_g + Number(c.proteinas_g || 0)),
    carbohidratos_g: r1(t.carbohidratos_g + Number(c.carbohidratos_g || 0)),
    grasas_g: r1(t.grasas_g + Number(c.grasas_g || 0)),
  }), { kcal: 0, proteinas_g: 0, carbohidratos_g: 0, grasas_g: 0 })
}

/**
 * Estado de un día frente al objetivo (el mismo criterio que el Pilar C).
 * - 'vacio': sin registros
 * - 'bajo_minimo': por debajo del mínimo seguro → aviso de salud, sin puntos de calorías
 * - 'en_objetivo': dentro de ±10 % del objetivo
 * - 'por_debajo' / 'por_encima'
 */
export function estadoDia(total, { objetivoKcal, objetivoProteina, sexo }, margen = 0.10) {
  const minimo = KCAL_MINIMO[sexo] ?? 1200
  const proteinaOk = objetivoProteina ? total.proteinas_g >= objetivoProteina : false
  let kcal
  if (!total.kcal) kcal = 'vacio'
  else if (total.kcal < minimo) kcal = 'bajo_minimo'
  else if (Math.abs(total.kcal - objetivoKcal) <= objetivoKcal * margen) kcal = 'en_objetivo'
  else kcal = total.kcal < objetivoKcal ? 'por_debajo' : 'por_encima'
  return { kcal, proteinaOk, minimo, restantes: Math.max(0, objetivoKcal - total.kcal) }
}

/** Quita tildes y pasa a minúsculas (igual que la columna "busqueda" de la base de datos). */
export function normalizar(texto) {
  return texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
}

/** Distribución orientativa de carbohidratos y grasas con las kcal que quedan tras la proteína. */
export function repartoMacros(objetivoKcal, objetivoProteina) {
  const grasas = Math.round((objetivoKcal * 0.27) / 9)
  const carbohidratos = Math.max(0, Math.round((objetivoKcal - objetivoProteina * 4 - grasas * 9) / 4))
  return { proteinas_g: objetivoProteina, carbohidratos_g: carbohidratos, grasas_g: grasas }
}

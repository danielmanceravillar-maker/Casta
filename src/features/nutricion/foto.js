// Ayudas para la comida por foto (sin React, con tests)

// Cambia los gramos de un alimento detectado y recalcula sus kcal y macros en proporción
export function escalarAlimento(a, gramos) {
  const g = Math.min(Math.max(Number(gramos) || 0, 0), 3000)
  const base = Number(a.base_g ?? a.cantidad_g) || 0
  const r = base > 0 ? g / base : 0
  const orig = a.original ?? a
  const d = (x) => Math.round(x * r * 10) / 10
  return {
    ...a, base_g: base, original: orig, cantidad_g: g,
    kcal: Math.round(orig.kcal * r), proteinas_g: d(orig.proteinas_g), carbohidratos_g: d(orig.carbohidratos_g), grasas_g: d(orig.grasas_g),
  }
}

// Corrección a mano de un alimento detectado (nombre, kcal o macros).
// Lo corregido pasa a ser la nueva referencia: si luego cambias los gramos, se escala desde aquí.
export function corregirAlimento(a, cambios) {
  const n = { ...a, ...cambios }
  for (const k of ['kcal', 'proteinas_g', 'carbohidratos_g', 'grasas_g']) n[k] = Math.max(Number(n[k]) || 0, 0)
  n.nombre = String(n.nombre ?? '').slice(0, 70)
  const { original: _o, ...resto } = n
  return { ...resto, base_g: Number(n.cantidad_g) || 0, original: { kcal: n.kcal, proteinas_g: n.proteinas_g, carbohidratos_g: n.carbohidratos_g, grasas_g: n.grasas_g } }
}

// Un alimento que la IA no vio y añades tú
export const alimentoManual = () => ({ nombre: 'Otro alimento', cantidad_g: 100, base_g: 100, kcal: 0, proteinas_g: 0, carbohidratos_g: 0, grasas_g: 0, manual: true })

// Lo convierte en una fila de "comidas" respetando los límites de la base de datos
export function aEntrada(a, momento) {
  const lim = (x, max) => Math.min(Math.max(Number(x) || 0, 0), max)
  return {
    momento,
    descripcion: `📷 ${String(a.nombre).slice(0, 70)}`,
    alimento_id: null,
    cantidad_g: a.cantidad_g >= 1 ? Math.round(lim(a.cantidad_g, 3000) * 10) / 10 : null,
    kcal: Math.round(lim(a.kcal, 4000)),
    proteinas_g: lim(a.proteinas_g, 300), carbohidratos_g: lim(a.carbohidratos_g, 600), grasas_g: lim(a.grasas_g, 300),
  }
}

export const totalDe = (lista) => {
  const s = (k) => Math.round(lista.reduce((t, a) => t + (Number(a[k]) || 0), 0) * 10) / 10
  return { kcal: Math.round(s('kcal')), proteinas_g: s('proteinas_g'), carbohidratos_g: s('carbohidratos_g'), grasas_g: s('grasas_g') }
}

// Coste aproximado por foto (USD), para el panel del administrador
export const COSTE_FOTO = {
  'claude-opus-5-5': { nombre: 'Opus 5.5 (el más preciso)', usd: 0.02 },
  'claude-sonnet-5-5': { nombre: 'Sonnet 5.5 (equilibrado)', usd: 0.01 },
  'claude-haiku-5-5': { nombre: 'Haiku 5.5 (el más barato)', usd: 0.0005 },
}

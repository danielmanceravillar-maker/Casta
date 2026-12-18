// Precios de Claude (USD por millón de tokens) y validación de la respuesta.
// Se usan en el servidor y en los tests; si Anthropic cambia precios, cambiar aquí.
export const PRECIOS: Record<string, { entrada: number; salida: number }> = {
  'claude-opus-5-5': { entrada: 4, salida: 20 },
  'claude-sonnet-5-5': { entrada: 2, salida: 10 },
  'claude-haiku-5-5': { entrada: 0.1, salida: 0.5 },
}

export function costeUsd(modelo: string, entrada: number, salida: number): number {
  const p = PRECIOS[modelo] ?? PRECIOS['claude-opus-5-5']
  return Math.round(((entrada * p.entrada + salida * p.salida) / 1e6) * 1e6) / 1e6
}

const n = (v: unknown, max: number) => {
  const x = Number(v)
  return Number.isFinite(x) ? Math.min(Math.max(Math.round(x * 10) / 10, 0), max) : 0
}

export type Alimento = { nombre: string; cantidad_g: number; kcal: number; proteinas_g: number; carbohidratos_g: number; grasas_g: number }

// Limpia lo que devuelve la IA: números en rango, textos cortos, totales recalculados
export function limpiarAnalisis(bruto: any) {
  const alimentos: Alimento[] = (Array.isArray(bruto?.alimentos) ? bruto.alimentos : []).slice(0, 12).map((a: any) => ({
    nombre: String(a?.nombre ?? 'Alimento').slice(0, 80),
    cantidad_g: n(a?.cantidad_g, 3000),
    kcal: n(a?.kcal, 5000),
    proteinas_g: n(a?.proteinas_g, 500),
    carbohidratos_g: n(a?.carbohidratos_g, 800),
    grasas_g: n(a?.grasas_g, 500),
  })).filter((a: Alimento) => a.cantidad_g > 0 || a.kcal > 0)
  const suma = (k: keyof Omit<Alimento, 'nombre'>) => Math.round(alimentos.reduce((s, a) => s + a[k], 0) * 10) / 10
  return {
    es_comida: Boolean(bruto?.es_comida) && alimentos.length > 0,
    descripcion: String(bruto?.descripcion ?? '').slice(0, 140),
    alimentos,
    total: { kcal: suma('kcal'), proteinas_g: suma('proteinas_g'), carbohidratos_g: suma('carbohidratos_g'), grasas_g: suma('grasas_g') },
    confianza: ['alta', 'media', 'baja'].includes(bruto?.confianza) ? bruto.confianza : 'baja',
    aviso: String(bruto?.aviso ?? '').slice(0, 200),
  }
}

export const ESQUEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['es_comida', 'descripcion', 'alimentos', 'confianza', 'aviso'],
  properties: {
    es_comida: { type: 'boolean' },
    descripcion: { type: 'string' },
    alimentos: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['nombre', 'cantidad_g', 'kcal', 'proteinas_g', 'carbohidratos_g', 'grasas_g'],
        properties: {
          nombre: { type: 'string' },
          cantidad_g: { type: 'number' },
          kcal: { type: 'number' },
          proteinas_g: { type: 'number' },
          carbohidratos_g: { type: 'number' },
          grasas_g: { type: 'number' },
        },
      },
    },
    confianza: { type: 'string', enum: ['alta', 'media', 'baja'] },
    aviso: { type: 'string' },
  },
}

export const INSTRUCCIONES = `Eres el asistente de nutrición de CASTA, una app de gimnasio en español (España y Latinoamérica).
Te llega la foto de un plato o comida. Identifica cada alimento visible y estima su peso en gramos y sus calorías y macronutrientes (proteínas, hidratos de carbono y grasas, en gramos) para la cantidad que se ve.
Usa raciones realistas de España y Latinoamérica y valores de tablas nutricionales habituales. Ten en cuenta aceite, salsas y frituras cuando se vean.
Si la persona añade una nota (por ejemplo "con aceite" o "media ración"), úsala.
Escribe los nombres en español, cortos y claros ("Arroz blanco cocido", "Pechuga de pollo a la plancha").
"descripcion" es un resumen del plato en pocas palabras. "confianza" refleja lo seguro que estás de las cantidades. En "aviso" pon, si hace falta, una frase corta sobre lo que no se puede ver (por ejemplo el aceite o lo que hay debajo); si no, déjalo vacío.
Si la foto no muestra comida o bebida, pon es_comida en false y la lista vacía.
No des consejos médicos ni comentes el cuerpo ni el peso de nadie.`

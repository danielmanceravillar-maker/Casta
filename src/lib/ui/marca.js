// Color de marca de un gimnasio Pro, siempre legible sobre el fondo oscuro de CASTA.
// Si el color elegido es muy oscuro, se aclara mezclándolo con blanco hasta que se vea bien.

const aRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const aHex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`.toUpperCase()

/** Luminancia relativa (WCAG) de 0 (negro) a 1 (blanco). */
export function luminancia(hex) {
  const [r, g, b] = aRgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Contraste WCAG entre dos colores (1 a 21). */
export function contraste(a, b) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

export const esHexValido = (hex) => typeof hex === 'string' && /^#[0-9A-Fa-f]{6}$/.test(hex)

/** Devuelve el color (aclarado si hace falta) con contraste ≥ 3 sobre el fondo #141417. */
export function colorMarcaLegible(hex, fondo = '#141417') {
  if (!esHexValido(hex)) return null
  const base = aRgb(hex)
  for (let t = 0; t <= 1.0001; t += 0.05) {
    const mezcla = base.map((v) => v + (255 - v) * t)
    const c = aHex(mezcla)
    if (contraste(c, fondo) >= 3) return c
  }
  return '#FFFFFF'
}

/** Estilo CSS que tiñe con la marca todo lo dorado de dentro (las clases *-oro usan --color-oro). */
export function estiloMarca(hex) {
  const c = colorMarcaLegible(hex)
  if (!c) return undefined
  const claro = aHex(aRgb(c).map((v) => v + (255 - v) * 0.35))
  const hondo = aHex(aRgb(c).map((v) => v * 0.7))
  return { '--color-oro': c, '--color-oro-claro': claro, '--color-oro-hondo': hondo }
}

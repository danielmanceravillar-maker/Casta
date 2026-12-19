// =====================================================================
// CASTA · Dibuja la tarjeta semanal (1080 × 1920, formato historias) en un canvas
// Se genera en el propio móvil: no se sube a ningún servidor.
// =====================================================================
export const ANCHO = 1080
export const ALTO = 1920
const SORA = '"Sora Variable", "Sora", system-ui, sans-serif'
const INTER = '"Inter Variable", "Inter", system-ui, sans-serif'
const C_MARCA = 'M332 176a112 112 0 1 0 0 160' // la "C" del logo (viewBox 512)

// Colores del tema que la persona tiene puesto (oro por defecto)
function colores() {
  const css = getComputedStyle(document.documentElement)
  const v = (n, d) => css.getPropertyValue(n).trim() || d
  return {
    oro: v('--color-oro', '#D9B56A'), claro: v('--color-oro-claro', '#F2DDA4'), hondo: v('--color-oro-hondo', '#9C7634'),
    rgb: v('--oro-rgb', '217,181,106'), fondo: '#0A0A0B', texto: '#F5F3EE', suave: 'rgba(245,243,238,.58)', tenue: 'rgba(245,243,238,.32)',
  }
}

export async function cargarFuentes() {
  if (!document.fonts?.load) return
  await Promise.all([`800 120px ${SORA}`, `700 80px ${SORA}`, `600 40px ${INTER}`, `500 40px ${INTER}`].map((f) => document.fonts.load(f).catch(() => {})))
}

// Texto con separación entre letras (letterSpacing no existe en todos los navegadores)
function espaciado(ctx, texto, x, y, sep) {
  const chars = [...texto]
  const total = chars.reduce((t, c) => t + ctx.measureText(c).width, 0) + sep * (chars.length - 1)
  let cx = x - total / 2
  for (const c of chars) { ctx.fillText(c, cx + ctx.measureText(c).width / 2, y); cx += ctx.measureText(c).width + sep }
}

function rectRedondo(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath()
}

// Recorta un texto para que quepa en un ancho
function ajustar(ctx, texto, max) {
  if (ctx.measureText(texto).width <= max) return texto
  let t = texto
  while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1)
  return `${t}…`
}

/** Dibuja el resumen (ver resumen.js) en el canvas */
export function dibujarTarjeta(canvas, r) {
  const k = colores()
  canvas.width = ANCHO; canvas.height = ALTO
  const ctx = canvas.getContext('2d')
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
  const oroGrad = (y1, y2) => { const g = ctx.createLinearGradient(0, y1, 0, y2); g.addColorStop(0, k.claro); g.addColorStop(0.55, k.oro); g.addColorStop(1, k.hondo); return g }

  // Fondo: obsidiana con luz del tema arriba y abajo
  ctx.fillStyle = k.fondo; ctx.fillRect(0, 0, ANCHO, ALTO)
  let g = ctx.createRadialGradient(ANCHO / 2, -120, 40, ANCHO / 2, -120, 1250)
  g.addColorStop(0, `rgba(${k.rgb},.34)`); g.addColorStop(0.45, `rgba(${k.rgb},.08)`); g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g; ctx.fillRect(0, 0, ANCHO, ALTO)
  g = ctx.createRadialGradient(ANCHO / 2, ALTO + 200, 40, ANCHO / 2, ALTO + 200, 900)
  g.addColorStop(0, `rgba(${k.rgb},.16)`); g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g; ctx.fillRect(0, 0, ANCHO, ALTO)
  // Trama fina diagonal
  ctx.save(); ctx.globalAlpha = 0.035; ctx.strokeStyle = k.texto; ctx.lineWidth = 1
  for (let x = -ALTO; x < ANCHO; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + ALTO, ALTO); ctx.stroke() }
  ctx.restore()

  // Logo
  const tam = 150, lx = ANCHO / 2 - tam / 2, ly = 130
  ctx.save(); ctx.shadowColor = `rgba(${k.rgb},.45)`; ctx.shadowBlur = 60
  rectRedondo(ctx, lx, ly, tam, tam, tam / 4); ctx.fillStyle = '#121214'; ctx.fill(); ctx.restore()
  rectRedondo(ctx, lx + 1, ly + 1, tam - 2, tam - 2, tam / 4); ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = 2; ctx.stroke()
  ctx.save(); ctx.translate(lx, ly); ctx.scale(tam / 512, tam / 512)
  ctx.strokeStyle = oroGrad(ly, ly + tam); ctx.lineWidth = 46; ctx.lineCap = 'round'; ctx.stroke(new Path2D(C_MARCA))
  ctx.beginPath(); ctx.arc(356, 256, 20, 0, Math.PI * 2); ctx.fillStyle = k.oro; ctx.fill(); ctx.restore()

  ctx.font = `800 54px ${SORA}`; ctx.fillStyle = oroGrad(345, 400); espaciado(ctx, 'CASTA', ANCHO / 2, 395, 22)
  ctx.font = `600 30px ${INTER}`; ctx.fillStyle = k.suave; espaciado(ctx, `MI SEMANA · ${r.rango.toUpperCase()}`, ANCHO / 2, 470, 6)

  // Alias
  ctx.font = `700 84px ${SORA}`; ctx.fillStyle = k.texto; ctx.fillText(ajustar(ctx, `@${r.alias}`, 900), ANCHO / 2, 600)

  // Puesto en la liga
  const cy = 670, ch = 430
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 20
  rectRedondo(ctx, 90, cy, 900, ch, 56)
  const gc = ctx.createLinearGradient(0, cy, 0, cy + ch); gc.addColorStop(0, '#17171A'); gc.addColorStop(1, '#0E0E10')
  ctx.fillStyle = gc; ctx.fill(); ctx.restore()
  rectRedondo(ctx, 91, cy + 1, 898, ch - 2, 55); ctx.strokeStyle = `rgba(${k.rgb},.35)`; ctx.lineWidth = 2; ctx.stroke()
  if (r.puesto) {
    ctx.font = `600 30px ${INTER}`; ctx.fillStyle = k.suave; espaciado(ctx, 'PUESTO EN LA LIGA', ANCHO / 2, cy + 85, 6)
    ctx.font = `800 230px ${SORA}`; ctx.fillStyle = oroGrad(cy + 120, cy + 320); ctx.fillText(`${r.puesto}º`, ANCHO / 2, cy + 310)
    ctx.font = `500 38px ${INTER}`; ctx.fillStyle = k.texto; ctx.fillText(ajustar(ctx, `de ${r.de} en ${r.liga}`, 800), ANCHO / 2, cy + 380)
  } else {
    ctx.font = `700 64px ${SORA}`; ctx.fillStyle = k.texto; ctx.fillText(`${r.entrenos} ${r.entrenos === 1 ? 'entreno' : 'entrenos'}`, ANCHO / 2, cy + 200)
    ctx.font = `500 36px ${INTER}`; ctx.fillStyle = k.suave; ctx.fillText('esta semana', ANCHO / 2, cy + 260)
  }

  // Puntos de la semana
  ctx.font = `800 170px ${SORA}`; ctx.fillStyle = k.texto; ctx.fillText(String(r.total), ANCHO / 2, 1300)
  ctx.font = `600 30px ${INTER}`; ctx.fillStyle = k.oro; espaciado(ctx, 'PUNTOS DE LA SEMANA', ANCHO / 2, 1360, 8)

  // Récords · racha · reto
  const tiles = [
    [String(r.records), r.records === 1 ? 'récord' : 'récords'],
    [String(r.racha), r.racha === 1 ? 'semana de racha' : 'semanas de racha'],
    [r.reto?.cumplido ? '✓' : '—', r.reto?.cumplido ? 'reto cumplido' : 'reto semanal'],
  ]
  const tw = 276, tg = 36, tx0 = (ANCHO - (tw * 3 + tg * 2)) / 2, ty = 1440, th = 230
  tiles.forEach(([v, t], i) => {
    const x = tx0 + i * (tw + tg)
    rectRedondo(ctx, x, ty, tw, th, 40); ctx.fillStyle = 'rgba(255,255,255,.045)'; ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 2; ctx.stroke()
    ctx.font = `800 96px ${SORA}`; ctx.fillStyle = i === 2 && r.reto?.cumplido ? k.oro : k.texto; ctx.fillText(v, x + tw / 2, ty + 125)
    ctx.font = `500 28px ${INTER}`; ctx.fillStyle = k.suave; ctx.fillText(t, x + tw / 2, ty + 180)
  })
  if (r.reto?.cumplido) { ctx.font = `500 28px ${INTER}`; ctx.fillStyle = k.tenue; ctx.fillText(ajustar(ctx, r.reto.texto, 900), ANCHO / 2, ty + th + 60) }

  // Pie
  ctx.font = `600 34px ${INTER}`; ctx.fillStyle = k.texto; ctx.fillText('Aquí gana quien más mejora.', ANCHO / 2, 1800)
  ctx.font = `500 28px ${INTER}`; ctx.fillStyle = k.tenue; ctx.fillText(window.location.host, ANCHO / 2, 1850)
}

/** Comparte la imagen con el menú del móvil; si no se puede, la descarga */
export async function compartirTarjeta(canvas, r) {
  const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/png'))
  const nombre = `casta-semana-${r.semana}.png`
  const archivo = new File([blob], nombre, { type: 'image/png' })
  const texto = r.puesto ? `Esta semana he quedado ${r.puesto}º en ${r.liga} con ${r.total} puntos en CASTA 💪` : `Mi semana en CASTA: ${r.total} puntos 💪`
  if (navigator.canShare?.({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo], text: texto }); return 'compartida' } catch (e) { if (e?.name === 'AbortError') return 'cancelada' }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  return 'descargada'
}

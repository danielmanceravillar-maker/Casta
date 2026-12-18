// =====================================================================
// CASTA · Estadísticas de "Mi progreso"
// Funciones puras (sin base de datos), comentadas y con tests.
// =====================================================================

// ---------- Fechas (siempre en formato 'AAAA-MM-DD', hora local) ----------
export function fechaLocal(d = new Date()) {
  const z = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`
}
const aFecha = (f) => new Date(`${f}T12:00:00`)
export const sumarDias = (f, n) => { const d = aFecha(f); d.setDate(d.getDate() + n); return fechaLocal(d) }
export function lunesDe(f) { const d = aFecha(f); const dia = (d.getDay() + 6) % 7; return sumarDias(f, -dia) }

// ---------- Grupos musculares ----------
export const GRUPOS = ['pecho', 'espalda', 'hombros', 'brazos', 'core', 'piernas', 'gluteos']
const ALIAS_GRUPO = { triceps: 'brazos', biceps: 'brazos', antebrazo: 'brazos' }
const grupoDe = (g) => ALIAS_GRUPO[g] ?? g

/** Series por grupo muscular: el principal cuenta 1 y cada secundario 0,5. */
export function seriesPorGrupo(series, desde, hasta) {
  const r = Object.fromEntries(GRUPOS.map((g) => [g, 0]))
  for (const s of series) {
    if (s.fecha < desde || s.fecha > hasta) continue
    const p = grupoDe(s.grupo)
    if (p in r) r[p] += 1
    for (const sec of new Set((s.secundarios ?? []).map(grupoDe))) if (sec in r && sec !== p) r[sec] += 0.5
  }
  return r
}

export const cargaTotal = (s) => Number(s.peso_kg || 0) + Number(s.peso_corporal_kg || 0)
export const volumenDe = (series) => Math.round(series.reduce((t, s) => t + cargaTotal(s) * Number(s.repeticiones || 0), 0))

/** Volumen (kg) de cada una de las últimas N semanas, de la más antigua a la actual. */
export function volumenSemanal(series, semanas = 8, hoy = fechaLocal()) {
  const actual = lunesDe(hoy)
  return Array.from({ length: semanas }, (_, i) => {
    const inicio = sumarDias(actual, -7 * (semanas - 1 - i))
    const fin = sumarDias(inicio, 6)
    return { semana: inicio, volumen: volumenDe(series.filter((s) => s.fecha >= inicio && s.fecha <= fin)) }
  })
}

// ---------- Constancia ----------
/**
 * Rachas en SEMANAS: una semana cuenta si llegas a tu objetivo de días de entreno.
 * La semana en curso solo suma si ya has cumplido; si no, no rompe la racha todavía.
 */
export function rachas(fechasEntreno, objetivo, hoy = fechaLocal()) {
  const porSemana = {}
  for (const f of new Set(fechasEntreno)) { const l = lunesDe(f); porSemana[l] = (porSemana[l] ?? 0) + 1 }
  const cumple = (l) => (porSemana[l] ?? 0) >= objetivo
  // mejor racha
  const semanas = Object.keys(porSemana).filter(cumple).sort()
  let mejor = 0, largo = 0, anterior = null
  for (const l of semanas) { largo = anterior && sumarDias(anterior, 7) === l ? largo + 1 : 1; mejor = Math.max(mejor, largo); anterior = l }
  // racha actual
  let l = lunesDe(hoy), actual = 0
  if (cumple(l)) actual++
  l = sumarDias(l, -7)
  while (cumple(l)) { actual++; l = sumarDias(l, -7) }
  return { actual, mejor: Math.max(mejor, actual), estaSemana: porSemana[lunesDe(hoy)] ?? 0 }
}

// ---------- Nivel y experiencia ----------
// XP que da cada cosa (AJUSTABLE)
export const XP = { entreno: 100, record: 50, semanaCumplida: 200, logro: 100 }
const RANGOS = ['Novato', 'Aprendiz', 'Constante', 'Atleta', 'Guerrero', 'Titán', 'Leyenda']

export function calcularXp({ entrenos = 0, records = 0, semanasCumplidas = 0, logros = 0 }) {
  return entrenos * XP.entreno + records * XP.record + semanasCumplidas * XP.semanaCumplida + logros * XP.logro
}
/** XP total necesaria para alcanzar un nivel: 0, 300, 900, 1800, 3000... */
export const xpParaNivel = (n) => 150 * n * (n - 1)
export function nivelDeXp(xp) {
  let n = 1
  while (xpParaNivel(n + 1) <= xp) n++
  const base = xpParaNivel(n), sig = xpParaNivel(n + 1)
  return { nivel: n, rango: RANGOS[Math.min(RANGOS.length - 1, Math.floor((n - 1) / 3))], xp, xpEnNivel: xp - base, xpNecesaria: sig - base, progreso: (xp - base) / (sig - base) }
}

// ---------- Fuerza ----------
/** Evolución del 1RM estimado: el mejor de cada día. El test inicial es el primer punto. */
export function evolucionRM(series, tests, ejercicioId) {
  const porDia = {}
  for (const t of tests) if (t.ejercicio_id === ejercicioId) porDia[t.fecha] = Math.max(porDia[t.fecha] ?? 0, Number(t.rm))
  for (const s of series) if (s.ejercicio_id === ejercicioId) porDia[s.fecha] = Math.max(porDia[s.fecha] ?? 0, Number(s.rm))
  return Object.entries(porDia).sort(([a], [b]) => a.localeCompare(b)).map(([fecha, rm]) => ({ fecha, valor: rm }))
}

/** Mejora en % entre el primer y el mejor valor. */
export function mejoraPorcentaje(puntos) {
  if (puntos.length < 2) return 0
  const inicio = puntos[0].valor, mejor = Math.max(...puntos.map((p) => p.valor))
  return inicio > 0 ? Math.round(((mejor - inicio) / inicio) * 1000) / 10 : 0
}

// ---------- Actividad ----------
/** Calorías ESTIMADAS por pasos (≈ 0,0005 kcal por paso y kg de peso). */
export const kcalPorPasos = (pasos, pesoKg) => Math.round(Number(pasos || 0) * Number(pesoKg || 0) * 0.0005)

// ---------- Resúmenes ----------
const media = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

/** Resumen de un periodo [desde, hasta]. */
export function resumenPeriodo({ series, actividad }, desde, hasta) {
  const s = series.filter((x) => x.fecha >= desde && x.fecha <= hasta)
  const a = actividad.filter((x) => x.fecha >= desde && x.fecha <= hasta)
  const pasos = a.map((x) => x.pasos).filter((x) => x != null).map(Number)
  const sueno = a.map((x) => x.horas_sueno).filter((x) => x != null).map(Number)
  return {
    sesiones: new Set(s.map((x) => x.fecha)).size,
    series: s.length,
    volumen: volumenDe(s),
    records: s.filter((x) => x.es_record).length,
    pasosMedia: pasos.length ? Math.round(media(pasos)) : null,
    suenoMedia: sueno.length ? Math.round(media(sueno) * 10) / 10 : null,
  }
}

/** Diferencia en % (null si no hay base para comparar). */
export const variacion = (ahora, antes) => (antes > 0 && ahora != null ? Math.round(((ahora - antes) / antes) * 100) : null)

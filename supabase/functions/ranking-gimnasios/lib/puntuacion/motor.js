// =====================================================================
// CASTA · MOTOR DE PUNTUACIÓN SEMANAL (máximo 1000 puntos, de lunes a domingo)
//
//   A · Progreso relativo ... 400  (mejora de tu fuerza frente a TU línea base)
//   B · Consistencia ........ 300  (entrenos frente a TU objetivo semanal + racha)
//   C · Nutrición ........... 200  (calorías y proteína frente a TUS objetivos)
//   D · Bonus ............... 100  (récords, retos, descanso y apoyo a amigos)
//
// Aquí no gana el que más levanta: gana el que más mejora y el más constante.
// Este archivo NO toca la base de datos: recibe datos y devuelve puntos con su
// explicación. Lo usa el servidor (función "calcular-puntos") y la app.
// Todos los números ajustables están en CONFIG. Tests: motor.test.js
// =====================================================================
import { EJERCICIOS_TEST, fuerzaRelativa } from '../calculos/fuerza.js'

export const CONFIG = {
  progreso: {
    max: 400,
    puntosPorCadaUnoPorCiento: 10,  // 1 % de mejora = 10 puntos (antes del multiplicador)
    topePorEjercicio: 100,          // nadie gana la semana con un solo ejercicio
    mejoraSospechosa: 10,           // > +10 % en una semana: se marca para revisión y se limita
    semanasBase: 4,                 // la línea base es la media de las 4 semanas anteriores
    multiplicadorNivel: { principiante: 1.5, intermedio: 1.0, avanzado: 0.7 },
  },
  consistencia: {
    max: 300,
    bonusRachaPorSemana: 0.05,      // +5 % por cada semana seguida cumpliendo el objetivo
    bonusRachaMax: 0.30,            // máximo +30 %
  },
  nutricion: {
    max: 200, registro: 60, calorias: 70, proteina: 70, margenKcal: 0.10,
    // PROTECCIÓN: comer por debajo del mínimo seguro nunca da puntos de calorías
    kcalMinimo: { hombre: 1500, mujer: 1200 },
  },
  bonus: {
    max: 100,
    porRecord: 15, recordsMax: 45,
    porReaccion: 2, reaccionesMax: 20,
    porNocheDescanso: 3, descansoMax: 15, horasDescanso: 7,
    retoSemanal: 20,
  },
  // Topes de lo creíble: 1RM estimado máximo respecto al peso corporal (antitrampas)
  topeRelativoPorDefecto: 4,
}

// ---------- utilidades de fechas ('AAAA-MM-DD') ----------
const aFecha = (f) => new Date(`${f}T12:00:00Z`)
export const sumarDias = (f, n) => { const d = aFecha(f); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
export const lunesDe = (f) => sumarDias(f, -((aFecha(f).getUTCDay() + 6) % 7))
const enRango = (f, desde, hasta) => f >= desde && f <= hasta
const redondear = (n) => Math.round(n)

// ---------- Retos semanales (rotan cada semana) ----------
export const RETOS = [
  { id: 'entrenos_3', texto: 'Entrena al menos 3 días', cumple: (d) => d.sesiones >= 3 },
  { id: 'piernas_2', texto: 'Entrena pierna 2 días', cumple: (d) => d.diasPorGrupo.piernas >= 2 },
  { id: 'pasos_5', texto: 'Registra tus pasos 5 días', cumple: (d) => d.diasPasos >= 5 },
  { id: 'series_40', texto: 'Completa 40 series', cumple: (d) => d.series >= 40 },
]
export function retoDeLaSemana(semanaInicio) {
  const n = Math.floor(aFecha(semanaInicio).getTime() / (7 * 864e5))
  return RETOS[((n % RETOS.length) + RETOS.length) % RETOS.length]
}

/**
 * Serie válida para competir: ejercicio oficial, no anulada por un reporte y creíble.
 */
export function serieValida(s, pesoCorporal, sexo) {
  if (!s.oficial || s.anulada) return false
  const ej = EJERCICIOS_TEST.find((e) => e.ejercicioId === s.ejercicio_id)
  const tope = (ej?.topeRelativo ?? CONFIG.topeRelativoPorDefecto) * (sexo === 'mujer' ? 0.8 : 1) * (pesoCorporal || 80)
  return s.rm > 0 && s.rm <= tope
}

/**
 * PILAR A · Progreso relativo.
 * Para cada ejercicio entrenado esta semana: mejor 1RM estimado de la semana frente a
 * la línea base (media de los mejores de las 4 semanas anteriores; si aún no hay
 * semanas anteriores, el test inicial). Mejora en % × 10 × multiplicador de nivel.
 */
export function pilarProgreso({ series, tests, nivel }, semanaInicio) {
  const C = CONFIG.progreso
  const fin = sumarDias(semanaInicio, 6)
  const mult = C.multiplicadorNivel[nivel] ?? 1
  const mejorPorSemana = {} // { ejercicio: { lunes: mejor } }
  for (const s of series) {
    const l = lunesDe(s.fecha)
    mejorPorSemana[s.ejercicio_id] ??= {}
    mejorPorSemana[s.ejercicio_id][l] = Math.max(mejorPorSemana[s.ejercicio_id][l] ?? 0, s.rm)
  }
  const detalle = []
  for (const [id, semanas] of Object.entries(mejorPorSemana)) {
    const actual = semanas[semanaInicio]
    if (!actual) continue
    const previas = Array.from({ length: C.semanasBase }, (_, i) => semanas[sumarDias(semanaInicio, -7 * (i + 1))]).filter(Boolean)
    const test = tests.find((t) => String(t.ejercicio_id) === id)?.rm
    const base = previas.length ? previas.reduce((a, b) => a + b, 0) / previas.length : test
    const nombre = series.find((s) => String(s.ejercicio_id) === id)?.nombre ?? 'Ejercicio'
    if (!base) { detalle.push({ ejercicio: nombre, base: null, actual, mejora: 0, puntos: 0, nota: 'Primera vez: fija tu línea base' }); continue }
    let mejora = ((actual - base) / base) * 100
    const sospechosa = mejora > C.mejoraSospechosa
    if (sospechosa) mejora = C.mejoraSospechosa
    const puntos = Math.min(C.topePorEjercicio, Math.max(0, mejora) * C.puntosPorCadaUnoPorCiento * mult)
    detalle.push({ ejercicio: nombre, base: +base.toFixed(1), actual: +actual.toFixed(1), mejora: +mejora.toFixed(1), puntos: redondear(puntos), revision: sospechosa })
  }
  detalle.sort((a, b) => b.puntos - a.puntos)
  const total = Math.min(C.max, detalle.reduce((t, d) => t + d.puntos, 0))
  return { puntos: redondear(total), multiplicador: mult, detalle, enRevision: detalle.some((d) => d.revision), fin }
}

/**
 * PILAR B · Consistencia.
 * Días entrenados (más el día comodín, si se usa) frente a tu objetivo semanal.
 * Base hasta 230 puntos + bonus de racha de +5 % por semana seguida (máx. +30 %) = 300.
 */
export function pilarConsistencia({ fechasEntreno, objetivo, comodines = [] }, semanaInicio) {
  const C = CONFIG.consistencia
  const fin = sumarDias(semanaInicio, 6)
  const diasSemana = (l) => new Set([...fechasEntreno, ...comodines].filter((f) => enRango(f, l, sumarDias(l, 6)))).size
  const sesiones = diasSemana(semanaInicio)
  const usoComodin = comodines.some((f) => enRango(f, semanaInicio, fin))
  // racha de semanas ANTERIORES cumplidas
  let racha = 0
  for (let l = sumarDias(semanaInicio, -7); racha < 52 && diasSemana(l) >= objetivo; l = sumarDias(l, -7)) racha++
  const bonus = Math.min(C.bonusRachaMax, racha * C.bonusRachaPorSemana)
  const base = (C.max / (1 + C.bonusRachaMax)) * Math.min(1, sesiones / objetivo)
  const puntos = Math.min(C.max, base * (1 + bonus))
  return { puntos: redondear(puntos), sesiones, objetivo, racha, bonusRacha: Math.round(bonus * 100), base: redondear(base), usoComodin }
}

/**
 * PILAR C · Nutrición.
 * Por cada día de la semana: registrar comidas (60 en total), calorías dentro de ±10 %
 * de tu objetivo (70) y llegar a tu proteína mínima (70).
 * Un día por debajo del mínimo seguro (1200 / 1500 kcal) NO suma puntos de calorías.
 */
export function pilarNutricion({ comidas, objetivoKcal, objetivoProteina, kcalMinimo = 0 }, semanaInicio) {
  const C = CONFIG.nutricion
  const porDia = {}
  for (const c of comidas) {
    if (!enRango(c.fecha, semanaInicio, sumarDias(semanaInicio, 6))) continue
    porDia[c.fecha] ??= { kcal: 0, proteina: 0 }
    porDia[c.fecha].kcal += Number(c.kcal || 0)
    porDia[c.fecha].proteina += Number(c.proteinas_g || 0)
  }
  const dias = Object.values(porDia)
  const diasKcal = objetivoKcal ? dias.filter((d) => d.kcal >= kcalMinimo && Math.abs(d.kcal - objetivoKcal) <= objetivoKcal * C.margenKcal).length : 0
  const diasBajoMinimo = kcalMinimo ? dias.filter((d) => d.kcal > 0 && d.kcal < kcalMinimo).length : 0
  const diasProteina = objetivoProteina ? dias.filter((d) => d.proteina >= objetivoProteina).length : 0
  const registro = (C.registro * dias.length) / 7, calorias = (C.calorias * diasKcal) / 7, proteina = (C.proteina * diasProteina) / 7
  return { puntos: redondear(Math.min(C.max, registro + calorias + proteina)), diasRegistrados: dias.length, diasKcal, diasProteina, diasBajoMinimo,
    detalle: { registro: redondear(registro), calorias: redondear(calorias), proteina: redondear(proteina) } }
}

/**
 * PILAR D · Bonus: récords personales, reto semanal, descanso (opcional) y apoyo a amigos.
 */
export function pilarBonus({ records, reaccionesDadas, actividad, datosReto }, semanaInicio) {
  const C = CONFIG.bonus
  const fin = sumarDias(semanaInicio, 6)
  const reto = retoDeLaSemana(semanaInicio)
  const retoCumplido = reto.cumple(datosReto)
  const noches = actividad.filter((a) => enRango(a.fecha, semanaInicio, fin) && Number(a.horas_sueno) >= C.horasDescanso).length
  const d = {
    records: Math.min(C.recordsMax, records * C.porRecord),
    reto: retoCumplido ? C.retoSemanal : 0,
    descanso: Math.min(C.descansoMax, noches * C.porNocheDescanso),
    apoyo: Math.min(C.reaccionesMax, reaccionesDadas * C.porReaccion),
  }
  return { puntos: Math.min(C.max, d.records + d.reto + d.descanso + d.apoyo), detalle: d, reto: { texto: reto.texto, cumplido: retoCumplido }, records, noches, reaccionesDadas }
}

/**
 * Calcula la puntuación completa de una semana.
 * @param datos {
 *   perfil: { nivel, sexo, peso_kg, dias_entreno_semana, objetivo_kcal, objetivo_proteina_g },
 *   series: [{ fecha, ejercicio_id, nombre, grupo, oficial, anulada, rm, es_record }],
 *   tests: [{ ejercicio_id, rm }], comidas: [{ fecha, kcal, proteinas_g }],
 *   actividad: [{ fecha, pasos, horas_sueno }], comodines: ['AAAA-MM-DD'], reaccionesDadas: número,
 *   fechasEntreno (opcional): todas las fechas con entreno, para calcular la racha
 * }
 */
export function puntuacionSemanal(datos, semanaInicio) {
  const { perfil } = datos
  const peso = Number(perfil.peso_kg) || 0
  const validas = datos.series.filter((s) => serieValida(s, peso, perfil.sexo))
  const fin = sumarDias(semanaInicio, 6)
  const deLaSemana = validas.filter((s) => enRango(s.fecha, semanaInicio, fin))
  const todasSemana = datos.series.filter((s) => enRango(s.fecha, semanaInicio, fin) && !s.anulada)

  const A = pilarProgreso({ series: validas, tests: datos.tests, nivel: perfil.nivel }, semanaInicio)
  const B = pilarConsistencia({
    fechasEntreno: datos.fechasEntreno ?? datos.series.filter((s) => !s.anulada).map((s) => s.fecha),
    objetivo: perfil.dias_entreno_semana || 3, comodines: datos.comodines ?? [],
  }, semanaInicio)
  const C = pilarNutricion({ comidas: datos.comidas ?? [], objetivoKcal: perfil.objetivo_kcal, objetivoProteina: perfil.objetivo_proteina_g,
    kcalMinimo: CONFIG.nutricion.kcalMinimo[perfil.sexo] ?? 1200 }, semanaInicio)
  const diasPorGrupo = {}
  for (const s of todasSemana) (diasPorGrupo[s.grupo] ??= new Set()).add(s.fecha)
  const D = pilarBonus({
    records: deLaSemana.filter((s) => s.es_record).length,
    reaccionesDadas: datos.reaccionesDadas ?? 0,
    actividad: datos.actividad ?? [],
    datosReto: {
      sesiones: B.sesiones, series: todasSemana.length,
      diasPasos: (datos.actividad ?? []).filter((a) => enRango(a.fecha, semanaInicio, fin) && a.pasos > 0).length,
      diasPorGrupo: Object.fromEntries(['piernas', 'pecho', 'espalda'].map((g) => [g, diasPorGrupo[g]?.size ?? 0])),
    },
  }, semanaInicio)

  // Fuerza relativa (tipo DOTS) con los mejores de las últimas 4 semanas, solo informativa
  const rms = {}
  for (const e of EJERCICIOS_TEST) {
    const vals = validas.filter((s) => s.ejercicio_id === e.ejercicioId && s.fecha >= sumarDias(semanaInicio, -21) && s.fecha <= fin).map((s) => s.rm)
    if (vals.length) rms[e.clave] = Math.max(...vals)
  }
  const fr = fuerzaRelativa(rms, peso, perfil.sexo)

  return {
    semana_inicio: semanaInicio,
    progreso: A.puntos, consistencia: B.puntos, nutricion: C.puntos, bonus: D.puntos,
    total: A.puntos + B.puntos + C.puntos + D.puntos,
    fuerza_relativa: fr || null,
    desglose: { progreso: A, consistencia: B, nutricion: C, bonus: D },
  }
}

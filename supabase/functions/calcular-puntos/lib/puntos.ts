// =====================================================================
// CASTA · Cálculo de puntos de liga en el servidor (código compartido)
// Lo usan "calcular-puntos" (cuando alguien abre la app) y "cierre-diario" (cada noche, para todos).
// Al desplegar se copia como lib/puntos.ts junto a lib/puntuacion/motor.js y lib/calculos/fuerza.js.
// Este archivo es el original: si lo cambias, vuelve a copiarlo en las dos funciones.
// =====================================================================
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { puntuacionSemanal, lunesDe, sumarDias } from './puntuacion/motor.js'

export const hoyMadrid = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })

// Supabase devuelve como mucho 1000 filas por consulta: se piden por páginas
export async function todas(consulta: (desde: number, hasta: number) => any) {
  const filas: any[] = []
  for (let i = 0; ; i += 1000) {
    const { data, error } = await consulta(i, i + 999)
    if (error) throw error
    filas.push(...data)
    if (data.length < 1000) return filas
  }
}
export const trozos = <T,>(l: T[], n = 150) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n))
const agrupar = (l: any[]): Record<string, any[]> => l.reduce((m: Record<string, any[]>, x: any) => { (m[x.user_id] ??= []).push(x); return m }, {})

/**
 * Calcula y guarda la puntuación de la semana actual y la anterior de los usuarios indicados.
 * Va en lotes de 150 personas y pide los datos en páginas de 1000 filas.
 * Devuelve las filas guardadas (para poder comparar posiciones antes/después).
 */
export async function calcularYGuardar(admin: SupabaseClient, ids: string[], hoy = hoyMadrid()) {
  const semana = lunesDe(hoy)
  const semanas = [semana, sumarDias(semana, -7)]
  const desdeRm = sumarDias(semana, -7 * 6)    // 5 semanas de base + margen
  const desdeRacha = sumarDias(semana, -7 * 53)
  const desdeCorto = sumarDias(semana, -7)
  const ahora = new Date().toISOString()

  const anulada = new Set((await todas((a, b) => admin.from('reportes').select('serie_id').eq('estado', 'aprobado').order('id').range(a, b))).map((r) => r.serie_id))
  const guardadas: any[] = []

  for (const lote of trozos([...new Set(ids)])) {
    const [perfiles, series, entrenos, tests, comidas, actividad, comodines, reacciones] = await Promise.all([
      todas((a, b) => admin.from('perfiles').select('id, nivel, sexo, peso_kg, dias_entreno_semana, objetivo_kcal, objetivo_proteina_g').in('id', lote).order('id').range(a, b)),
      todas((a, b) => admin.from('series').select('id, user_id, ejercicio_id, rm_estimado, es_record, entrenamientos!inner(fecha), ejercicios(nombre, grupo_muscular, creado_por)')
        .in('user_id', lote).gte('entrenamientos.fecha', desdeRm).order('id').range(a, b)),
      todas((a, b) => admin.from('entrenamientos').select('id, user_id, fecha, series!inner(id)').in('user_id', lote).gte('fecha', desdeRacha).order('id').range(a, b)),
      todas((a, b) => admin.from('tests_fuerza').select('user_id, ejercicio_id, rm_estimado').in('user_id', lote).order('id').range(a, b)),
      todas((a, b) => admin.from('comidas').select('user_id, fecha, kcal, proteinas_g').in('user_id', lote).gte('fecha', desdeCorto).order('id').range(a, b)),
      todas((a, b) => admin.from('actividad_diaria').select('user_id, fecha, pasos, horas_sueno').in('user_id', lote).gte('fecha', desdeCorto).order('user_id').order('fecha').range(a, b)),
      todas((a, b) => admin.from('comodines').select('user_id, fecha').in('user_id', lote).order('temporada_id').order('user_id').range(a, b)),
      todas((a, b) => admin.from('reacciones').select('user_id, creado_en, feed_liga(user_id)').in('user_id', lote).gte('creado_en', desdeCorto).order('feed_id').order('user_id').range(a, b)),
    ])
    const S = agrupar(series), E = agrupar(entrenos), T = agrupar(tests), C = agrupar(comidas), A = agrupar(actividad), CO = agrupar(comodines), R = agrupar(reacciones)

    const filas: any[] = []
    for (const p of perfiles) {
      if (!p.nivel || !p.dias_entreno_semana) continue // registro sin terminar
      const datos = {
        perfil: p,
        series: (S[p.id] ?? []).map((s) => ({
          fecha: s.entrenamientos.fecha, ejercicio_id: s.ejercicio_id, nombre: s.ejercicios?.nombre, grupo: s.ejercicios?.grupo_muscular,
          oficial: s.ejercicios?.creado_por === null, anulada: anulada.has(s.id), rm: Number(s.rm_estimado), es_record: s.es_record,
        })),
        fechasEntreno: (E[p.id] ?? []).map((e) => e.fecha),
        tests: (T[p.id] ?? []).map((t) => ({ ejercicio_id: t.ejercicio_id, rm: Number(t.rm_estimado) })),
        comidas: C[p.id] ?? [],
        actividad: A[p.id] ?? [],
        comodines: (CO[p.id] ?? []).map((c) => c.fecha),
      }
      for (const l of semanas) {
        const fin = sumarDias(l, 6)
        const dadas = (R[p.id] ?? []).filter((r) => r.feed_liga?.user_id !== p.id)
          .filter((r) => { const f = new Date(r.creado_en).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' }); return f >= l && f <= fin }).length
        const r = puntuacionSemanal({ ...datos, reaccionesDadas: dadas }, l)
        filas.push({ user_id: p.id, semana_inicio: l, progreso: r.progreso, consistencia: r.consistencia, nutricion: r.nutricion,
          bonus: r.bonus, desglose: r.desglose, fuerza_relativa: r.fuerza_relativa, calculado_en: ahora })
      }
    }
    for (const t of trozos(filas, 500)) {
      const { error } = await admin.from('puntuaciones_semanales').upsert(t, { onConflict: 'user_id,semana_inicio' })
      if (error) throw error
    }
    guardadas.push(...filas)
  }
  return { semana, filas: guardadas }
}

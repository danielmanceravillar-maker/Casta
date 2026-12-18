// =====================================================================
// CASTA · Función del servidor "calcular-puntos"
// Calcula en el SERVIDOR (no en el móvil, para que nadie pueda inventarse puntos)
// la puntuación de la semana actual y la anterior del usuario y de todos sus
// compañeros de liga, usando el mismo motor que la app (src/lib/puntuacion/motor.js).
// Al desplegar se copian junto a este archivo: lib/puntuacion/motor.js y lib/calculos/fuerza.js
// =====================================================================
import { createClient } from 'npm:@supabase/supabase-js@2'
import { puntuacionSemanal, lunesDe, sumarDias } from './lib/puntuacion/motor.js'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

function claveServidor(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (legacy) return legacy
  try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default } catch { return '' }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const admin = createClient(url, claveServidor(), { auth: { persistSession: false } })

    // ¿Quién llama?
    const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '')
    const { data: { user }, error: eUser } = await admin.auth.getUser(token)
    if (eUser || !user) return json({ error: 'No autorizado' }, 401)

    // El usuario y todos sus compañeros de liga
    const { data: mias } = await admin.from('miembros_liga').select('liga_id').eq('user_id', user.id)
    const ligas = (mias ?? []).map((m) => m.liga_id)
    const { data: comp } = ligas.length ? await admin.from('miembros_liga').select('user_id').in('liga_id', ligas) : { data: [] }
    const ids = [...new Set([user.id, ...(comp ?? []).map((c) => c.user_id)])]

    const hoy = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
    const semana = lunesDe(hoy)
    const semanas = [semana, sumarDias(semana, -7)]
    const desdeRm = sumarDias(semana, -7 * 6)   // 5 semanas de base + margen
    const desdeRacha = sumarDias(semana, -7 * 53)
    const desdeCorto = sumarDias(semana, -7)

    const [perfiles, series, entrenos, tests, comidas, actividad, comodines, reacciones, anuladas] = await Promise.all([
      admin.from('perfiles').select('id, nivel, sexo, peso_kg, dias_entreno_semana, objetivo_kcal, objetivo_proteina_g').in('id', ids),
      admin.from('series').select('id, user_id, ejercicio_id, rm_estimado, es_record, entrenamientos!inner(fecha), ejercicios(nombre, grupo_muscular, creado_por)')
        .in('user_id', ids).gte('entrenamientos.fecha', desdeRm).limit(20000),
      admin.from('entrenamientos').select('user_id, fecha, series!inner(id)').in('user_id', ids).gte('fecha', desdeRacha).limit(20000),
      admin.from('tests_fuerza').select('user_id, ejercicio_id, rm_estimado').in('user_id', ids),
      admin.from('comidas').select('user_id, fecha, kcal, proteinas_g').in('user_id', ids).gte('fecha', desdeCorto),
      admin.from('actividad_diaria').select('user_id, fecha, pasos, horas_sueno').in('user_id', ids).gte('fecha', desdeCorto),
      admin.from('comodines').select('user_id, fecha').in('user_id', ids),
      admin.from('reacciones').select('user_id, creado_en, feed_liga(user_id)').in('user_id', ids).gte('creado_en', desdeCorto),
      admin.from('reportes').select('serie_id').eq('estado', 'aprobado'),
    ])
    for (const r of [perfiles, series, entrenos, tests, comidas, actividad, comodines, reacciones, anuladas]) if (r.error) throw r.error
    const anulada = new Set((anuladas.data ?? []).map((r) => r.serie_id))

    const filas = []
    for (const p of perfiles.data ?? []) {
      if (!p.nivel || !p.dias_entreno_semana) continue // registro sin terminar
      const mias = (series.data ?? []).filter((s) => s.user_id === p.id).map((s) => ({
        fecha: s.entrenamientos.fecha, ejercicio_id: s.ejercicio_id, nombre: s.ejercicios?.nombre, grupo: s.ejercicios?.grupo_muscular,
        oficial: s.ejercicios?.creado_por === null, anulada: anulada.has(s.id), rm: Number(s.rm_estimado), es_record: s.es_record,
      }))
      const datos = {
        perfil: p, series: mias,
        fechasEntreno: (entrenos.data ?? []).filter((e) => e.user_id === p.id).map((e) => e.fecha),
        tests: (tests.data ?? []).filter((t) => t.user_id === p.id).map((t) => ({ ejercicio_id: t.ejercicio_id, rm: Number(t.rm_estimado) })),
        comidas: (comidas.data ?? []).filter((c) => c.user_id === p.id),
        actividad: (actividad.data ?? []).filter((a) => a.user_id === p.id),
        comodines: (comodines.data ?? []).filter((c) => c.user_id === p.id).map((c) => c.fecha),
      }
      for (const l of semanas) {
        const fin = sumarDias(l, 6)
        const dadas = (reacciones.data ?? []).filter((r) => r.user_id === p.id && r.feed_liga?.user_id !== p.id)
          .filter((r) => { const f = new Date(r.creado_en).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' }); return f >= l && f <= fin }).length
        const r = puntuacionSemanal({ ...datos, reaccionesDadas: dadas }, l)
        filas.push({ user_id: p.id, semana_inicio: l, progreso: r.progreso, consistencia: r.consistencia, nutricion: r.nutricion,
          bonus: r.bonus, desglose: r.desglose, fuerza_relativa: r.fuerza_relativa, calculado_en: new Date().toISOString() })
      }
    }
    if (filas.length) {
      const { error } = await admin.from('puntuaciones_semanales').upsert(filas, { onConflict: 'user_id,semana_inicio' })
      if (error) throw error
    }
    return json({ ok: true, usuarios: ids.length, semana })
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 500)
  }
})

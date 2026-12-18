// =====================================================================
// CASTA · Función del servidor "ranking-gimnasios"
// Calcula la clasificación de los gimnasios de una provincia (fórmula 40/30/30)
// y sus tres top 10, con el mismo motor de puntos que las ligas.
// Se llama al abrir la sección Gimnasios; si se calculó hace menos de 5 min, no repite.
// Al desplegar se copian: lib/puntuacion/motor.js, lib/puntuacion/gimnasios.js y lib/calculos/fuerza.js
// =====================================================================
import { createClient } from 'npm:@supabase/supabase-js@2'
import { puntuacionSemanal, lunesDe, sumarDias } from './lib/puntuacion/motor.js'
import { puntuacionGimnasio, clasificar } from './lib/puntuacion/gimnasios.js'

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })
const ESPERA_MIN = 5
const SEMANAS = 4 // la actual y las 3 anteriores (para la evolución)

function claveServidor(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (legacy) return legacy
  try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default } catch { return '' }
}

// Supabase devuelve como mucho 1000 filas por consulta: se piden por páginas
async function todas(consulta: (desde: number, hasta: number) => any) {
  const filas: any[] = []
  for (let i = 0; ; i += 1000) {
    const { data, error } = await consulta(i, i + 999)
    if (error) throw error
    filas.push(...data)
    if (data.length < 1000) return filas
  }
}
const trozos = <T,>(l: T[], n = 150) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n))

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, claveServidor(), { auth: { persistSession: false } })
    const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '')
    const { data: { user } } = await admin.auth.getUser(token)
    if (!user) return json({ error: 'No autorizado' }, 401)

    const { provincia_id, forzar } = await req.json().catch(() => ({}))
    if (!provincia_id) return json({ error: 'Falta la provincia' }, 400)

    const hoy = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
    const semana = lunesDe(hoy)
    const { data: gyms } = await admin.from('gimnasios').select('id, nombre').eq('provincia_id', provincia_id).eq('activo', true)
    if (!gyms?.length) return json({ ok: true, gimnasios: 0 })
    const gymIds = gyms.map((g) => g.id)

    // ¿Calculado hace poco? Entonces no se repite (ahorra recursos)
    if (!forzar) {
      const { data: ult } = await admin.from('puntuaciones_gimnasio').select('calculado_en').in('gimnasio_id', gymIds)
        .eq('semana_inicio', semana).order('calculado_en', { ascending: false }).limit(1)
      if (ult?.[0] && Date.now() - new Date(ult[0].calculado_en).getTime() < ESPERA_MIN * 60000) return json({ ok: true, cache: true })
    }

    const perfiles = await todas((a, b) => admin.from('perfiles')
      .select('id, alias, visibilidad, gimnasio_id, nivel, sexo, peso_kg, dias_entreno_semana, objetivo_kcal, objetivo_proteina_g')
      .in('gimnasio_id', gymIds).eq('registro_completo', true).range(a, b))
    const ids = perfiles.map((p) => p.id)
    const semanas = Array.from({ length: SEMANAS }, (_, i) => sumarDias(semana, -7 * i))
    const desdeRm = sumarDias(semana, -7 * (SEMANAS + 5))
    const desdeRacha = sumarDias(semana, -7 * 30)

    const series: any[] = [], entrenos: any[] = [], tests: any[] = [], comodines: any[] = [], videos: any[] = []
    for (const lote of trozos(ids)) {
      series.push(...await todas((a, b) => admin.from('series')
        .select('id, user_id, ejercicio_id, rm_estimado, es_record, entrenamientos!inner(fecha), ejercicios(nombre, grupo_muscular, creado_por)')
        .in('user_id', lote).gte('entrenamientos.fecha', desdeRm).order('id').range(a, b)))
      entrenos.push(...await todas((a, b) => admin.from('entrenamientos').select('user_id, fecha').in('user_id', lote).gte('fecha', desdeRacha).order('id').range(a, b)))
      tests.push(...await todas((a, b) => admin.from('tests_fuerza').select('user_id, ejercicio_id, rm_estimado').in('user_id', lote).order('id').range(a, b)))
      comodines.push(...await todas((a, b) => admin.from('comodines').select('user_id, fecha').in('user_id', lote).range(a, b)))
      videos.push(...await todas((a, b) => admin.from('videos_verificacion').select('user_id, serie_id, creado_en').in('user_id', lote).range(a, b)))
    }
    const anuladas = new Set((await todas((a, b) => admin.from('reportes').select('serie_id').eq('estado', 'aprobado').range(a, b))).map((r) => r.serie_id))
    const fechaSerie = new Map(series.map((s) => [s.id, s.entrenamientos.fecha]))

    const agrupar = (l: any[]) => l.reduce((m, x) => { (m[x.user_id] ??= []).push(x); return m }, {} as Record<string, any[]>)
    const S = agrupar(series), E = agrupar(entrenos), T = agrupar(tests), CO = agrupar(comodines), V = agrupar(videos)

    const filasPunt: any[] = [], filasTops: any[] = []
    for (const l of semanas) {
      const fin = sumarDias(l, 6)
      const resultados = gyms.map((g) => {
        const usuarios = perfiles.filter((p) => p.gimnasio_id === g.id).map((p) => {
          const datos = {
            perfil: p,
            series: (S[p.id] ?? []).map((s) => ({ fecha: s.entrenamientos.fecha, ejercicio_id: s.ejercicio_id, nombre: s.ejercicios?.nombre,
              grupo: s.ejercicios?.grupo_muscular, oficial: s.ejercicios?.creado_por === null, anulada: anuladas.has(s.id), rm: Number(s.rm_estimado), es_record: s.es_record })),
            fechasEntreno: (E[p.id] ?? []).map((e) => e.fecha),
            tests: (T[p.id] ?? []).map((t) => ({ ejercicio_id: t.ejercicio_id, rm: Number(t.rm_estimado) })),
            comidas: [], actividad: [], comodines: (CO[p.id] ?? []).map((c) => c.fecha),
          }
          const r = puntuacionSemanal(datos, l)
          const verificado = (V[p.id] ?? []).some((v) => { const f = fechaSerie.get(v.serie_id); return f && f >= sumarDias(l, -21) && f <= fin && !anuladas.has(v.serie_id) })
          return { user_id: p.id, alias: p.alias, publico: p.visibilidad === 'alias', activo: (E[p.id] ?? []).some((e) => e.fecha >= l && e.fecha <= fin),
            fuerzaRelativa: Number(r.fuerza_relativa) || 0, progreso: r.progreso, consistencia: r.consistencia, sesiones: r.desglose.consistencia.sesiones, verificado }
        })
        return { gimnasio_id: g.id, nombre: g.nombre, ...puntuacionGimnasio(usuarios) }
      })
      for (const g of clasificar(resultados)) {
        filasPunt.push({ gimnasio_id: g.gimnasio_id, semana_inicio: l, fuerza: g.fuerza, progreso: g.progreso, participacion: g.participacion,
          total: g.total, usuarios_activos: g.usuarios_activos, registrados: g.registrados, fuerza_media: g.fuerza_media,
          oficial: g.oficial, posicion: g.posicion, calculado_en: new Date().toISOString() })
        for (const tipo of ['fuerza', 'progreso', 'constancia'])
          for (const t of g.tops[tipo]) filasTops.push({ gimnasio_id: g.gimnasio_id, semana_inicio: l, tipo, ...t })
      }
    }

    const { error: e1 } = await admin.from('puntuaciones_gimnasio').upsert(filasPunt, { onConflict: 'gimnasio_id,semana_inicio' })
    if (e1) throw e1
    const { error: e2 } = await admin.from('tops_gimnasio').delete().in('gimnasio_id', gymIds).in('semana_inicio', semanas)
    if (e2) throw e2
    for (const lote of trozos(filasTops, 500)) {
      const { error } = await admin.from('tops_gimnasio').insert(lote)
      if (error) throw error
    }
    return json({ ok: true, gimnasios: gyms.length, usuarios: ids.length, semana })
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 500)
  }
})

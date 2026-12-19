// =====================================================================
// CASTA · Función del servidor "cierre-diario"
// Cada noche (pg_cron, 03:15 UTC) y con la clave secreta casta_cron:
//  1) calcula la semana actual y la anterior de TODAS las personas que están en alguna liga
//     (mismo motor que la app), aunque nadie de esa liga haya abierto la app;
//  2) mira quién ha bajado de puesto en su liga y le deja el aviso "X te ha adelantado"
//     (como mucho 1 al día por persona; el push sale a partir de las 9:00 con enviar-recordatorios,
//     para no despertar a nadie de madrugada);
//  3) cierra las temporadas vencidas (medallas) y abre la siguiente.
// Al desplegar se copian: lib/puntos.ts y lib/ligas.ts (de functions/_compartido),
// lib/puntuacion/motor.js, lib/puntuacion/competicion.js y lib/calculos/fuerza.js
// =====================================================================
import { createClient } from 'npm:@supabase/supabase-js@2'
import { calcularYGuardar, todas, trozos } from './lib/puntos.ts'
import { rankingsDe } from './lib/ligas.ts'
import { adelantos, textoAdelanto } from './lib/puntuacion/competicion.js'

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })

function claveServidor(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (legacy) return legacy
  try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default } catch { return '' }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405)
  const inicio = Date.now()
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, claveServidor(), { auth: { persistSession: false } })

    // Solo el reloj de la base de datos (con la clave de Vault) puede lanzarla
    const clave = req.headers.get('x-cron-secret') ?? ''
    const { data: secreto, error: eS } = await admin.rpc('secreto_interno', { p_nombre: 'casta_cron' })
    if (eS) throw eS
    if (!clave || clave !== secreto) return json({ error: 'Clave incorrecta' }, 401)

    // 1) Todas las personas que están en alguna liga
    const miembros = await todas((a, b) => admin.from('miembros_liga').select('liga_id, user_id').order('liga_id').order('user_id').range(a, b))
    const ids = [...new Set(miembros.map((m) => m.user_id))]
    const { semana, filas } = await calcularYGuardar(admin, ids)

    // 2) Avisos de competición
    const avisos = await avisosDeAdelanto(admin, [...new Set(miembros.map((m) => m.liga_id))], semana)

    // 3) Temporadas vencidas: medallas y temporada nueva
    const { data: cerradas, error: eT } = await admin.rpc('cerrar_temporadas_vencidas')
    if (eT) throw eT

    const resumen = { ok: true, semana, usuarios: ids.length, filas: filas.length, avisos_adelanto: avisos, temporadas_cerradas: cerradas ?? 0, segundos: Math.round((Date.now() - inicio) / 100) / 10 }
    console.log('cierre-diario', JSON.stringify(resumen))
    return json(resumen)
  } catch (e) {
    console.error('cierre-diario', e)
    return json({ error: String((e as Error).message ?? e) }, 500)
  }
})

// Compara el puesto de cada persona con el del cálculo anterior de la misma semana
async function avisosDeAdelanto(admin: any, ligaIds: string[], semana: string) {
  const rankings = await rankingsDe(admin, ligaIds, semana)
  const antes = await todas((a, b) => admin.from('posiciones_liga').select('liga_id, user_id, semana_inicio, puesto').order('liga_id').order('user_id').range(a, b))
  const previo = new Map<string, Map<string, number>>()
  for (const p of antes) {
    if (p.semana_inicio !== semana) continue // semana nueva: todos empiezan de cero, no se avisa
    if (!previo.has(p.liga_id)) previo.set(p.liga_id, new Map())
    previo.get(p.liga_id)!.set(p.user_id, p.puesto)
  }

  // Un aviso por persona como mucho (si baja en varias ligas, la primera)
  const porPersona = new Map<string, { liga_id: string; titulo: string; cuerpo: string }>()
  const nuevas: any[] = []
  const ahora = new Date().toISOString()
  for (const [ligaId, { nombre, filas }] of rankings) {
    for (const a of adelantos(previo.get(ligaId) ?? new Map(), filas)) {
      if (!porPersona.has(a.user_id)) porPersona.set(a.user_id, { liga_id: ligaId, ...textoAdelanto(a.rival.alias, nombre, a.puesto) })
    }
    for (const f of filas) nuevas.push({ liga_id: ligaId, user_id: f.user_id, semana_inicio: semana, puesto: f.puesto, total: f.total, actualizado_en: ahora })
  }

  // ¿Ya recibió hoy uno de estos? (por si la función se lanza dos veces)
  const hace20h = new Date(Date.now() - 20 * 3600 * 1000).toISOString()
  const yaAvisados = new Set<string>()
  for (const t of trozos([...porPersona.keys()])) {
    const r = await todas((a, b) => admin.from('notificaciones').select('user_id').in('user_id', t).eq('tipo', 'adelanto').gte('creado_en', hace20h).order('id').range(a, b))
    for (const n of r) yaAvisados.add(n.user_id)
  }
  const inserts = [...porPersona].filter(([uid]) => !yaAvisados.has(uid)).map(([uid, n]) => ({
    user_id: uid, tipo: 'adelanto', titulo: n.titulo, cuerpo: n.cuerpo, url: `/ligas/${n.liga_id}`, push_pendiente: true,
  }))
  for (const t of trozos(inserts, 500)) {
    const { error } = await admin.from('notificaciones').insert(t)
    if (error) throw error
  }
  for (const t of trozos(nuevas, 500)) {
    const { error } = await admin.from('posiciones_liga').upsert(t, { onConflict: 'liga_id,user_id' })
    if (error) throw error
  }
  return inserts.length
}

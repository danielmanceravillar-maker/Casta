// =====================================================================
// CASTA · Función del servidor "enviar-recordatorios"
// - Cada 15 minutos la llama el reloj de la base de datos (pg_cron) con una clave secreta
//   y envía los avisos que tocan: hora de entrenar, apuntar comidas y cierre de semana.
// - Un usuario con sesión puede llamarla con { prueba: true } para recibir un aviso de prueba.
// Las claves VAPID están en Vault (casta_vapid_privada / casta_vapid_publica), nunca en el código.
// - También envía los push que dejó preparados "cierre-diario" (X te ha adelantado) entre las 9:00 y las 22:00,
//   y el domingo personaliza el aviso de cierre: "Vas 3º en <liga>, te faltan 40 puntos para el 2º".
// Al desplegar se copian lib/recordatorios.js y, de functions/_compartido, lib/push.ts, lib/puntos.ts y lib/ligas.ts,
// más lib/puntuacion/motor.js, lib/puntuacion/competicion.js y lib/calculos/fuerza.js
// =====================================================================
import { createClient } from 'npm:@supabase/supabase-js@2'
import { avisosPendientes, horaLocal, TEXTOS } from './lib/recordatorios.js'
import { crearEnviador } from './lib/push.ts'
import { calcularYGuardar, todas, trozos, hoyMadrid } from './lib/puntos.ts'
import { rankingsDe } from './lib/ligas.ts'
import { lunesDe } from './lib/puntuacion/motor.js'
import { situacion, elegirLigaDomingo, textoDomingo } from './lib/puntuacion/competicion.js'

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret' }
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

function claveServidor(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (legacy) return legacy
  try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default } catch { return '' }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, claveServidor(), { auth: { persistSession: false } })
    const secreto = async (n: string) => {
      const { data, error } = await admin.rpc('secreto_interno', { p_nombre: n })
      if (error) throw error
      return data as string
    }
    const enviar = await crearEnviador(admin)

    const esCron = req.headers.get('x-cron-secret')
    if (esCron) {
      if (esCron !== await secreto('casta_cron')) return json({ error: 'Clave incorrecta' }, 401)
      const competicion = await pushPendientes(admin, enviar)
      return json({ ...(await ronda(admin, enviar)), competicion })
    }

    // Aviso de prueba para el usuario con sesión
    const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '')
    const { data: { user } } = await admin.auth.getUser(token)
    if (!user) return json({ error: 'Tienes que iniciar sesión' }, 401)
    const { data: subs } = await admin.from('suscripciones_push').select('*').eq('user_id', user.id)
    if (!subs?.length) return json({ enviados: 0, error: 'Este dispositivo no tiene los avisos activados' })
    const enviados = await enviar(subs, { tipo: 'prueba', titulo: '¡Avisos activados! 🔔', cuerpo: 'Así te llegarán los recordatorios de CASTA.', url: '/ajustes' })
    return json({ enviados, dispositivos: subs.length })
  } catch (e) {
    console.error(e)
    return json({ error: String((e as Error).message ?? e) }, 500)
  }
})

// Una ronda del reloj: mira a quién le toca cada aviso y lo envía
async function ronda(admin: any, enviar: (subs: any[], aviso: any) => Promise<number>) {
  const ahora = new Date()
  const subs = await todas((a, b) => admin.from('suscripciones_push').select('*').range(a, b))
  const porUsuario = new Map<string, any[]>()
  for (const s of subs) porUsuario.set(s.user_id, [...(porUsuario.get(s.user_id) ?? []), s])

  // Todos los que guardaron horarios (aunque no tengan avisos en el móvil: les llega a la campana de la app)
  const recs: any[] = await todas((a, b) => admin.from('recordatorios').select('*').range(a, b))
  // Quien activó los avisos pero nunca cambió los horarios usa los de por defecto
  const conRec = new Set(recs.map((r) => r.user_id))
  for (const id of porUsuario.keys()) {
    if (!conRec.has(id)) recs.push({
      user_id: id, nuevo: true, zona: 'Europe/Madrid', entreno: true, entreno_hora: '19:00', entreno_dias: [1, 2, 3, 4, 5],
      comida: true, comida_hora: '21:30', semana: true, semana_hora: '19:00', enviado: {},
    })
  }

  // Primero, quién tiene algo pendiente (sin mirar lo hecho hoy)
  const candidatos = recs.map((r) => ({ r, ...avisosPendientes(r, ahora) })).filter((c) => c.tipos.length)
  if (!candidatos.length) return { usuarios: recs.length, enviados: 0 }

  // ¿Ya entrenó o apuntó comidas hoy? Entonces no se le molesta.
  const hecho = new Map<string, { entreno?: boolean; comida?: boolean }>()
  for (const grupo of trozos(candidatos)) {
    const ids = grupo.map((c) => c.r.user_id)
    const fechas = [...new Set(grupo.map((c) => c.fecha))]
    const [{ data: ent }, { data: com }] = await Promise.all([
      admin.from('entrenamientos').select('user_id, fecha').in('user_id', ids).in('fecha', fechas),
      admin.from('comidas').select('user_id, fecha').in('user_id', ids).in('fecha', fechas),
    ])
    const fechaDe = new Map(grupo.map((c) => [c.r.user_id, c.fecha]))
    for (const e of ent ?? []) if (fechaDe.get(e.user_id) === e.fecha) hecho.set(e.user_id, { ...hecho.get(e.user_id), entreno: true })
    for (const c of com ?? []) if (fechaDe.get(c.user_id) === c.fecha) hecho.set(c.user_id, { ...hecho.get(c.user_id), comida: true })
  }

  // Domingo: aviso de cierre personalizado con el puesto en la liga más reñida
  const domingo = await textosDomingo(admin, candidatos.filter((c) => c.tipos.includes('semana')).map((c) => c.r.user_id))

  let enviados = 0
  for (const c of candidatos) {
    const { tipos, fecha } = avisosPendientes(c.r, ahora, hecho.get(c.r.user_id) ?? {})
    if (!tipos.length) continue
    const enviado = { ...(c.r.enviado ?? {}) }
    for (const tipo of tipos) {
      const t = (tipo === 'semana' && domingo.get(c.r.user_id)) || (TEXTOS as any)[tipo]
      const susUsuario = porUsuario.get(c.r.user_id)
      if (susUsuario) enviados += await enviar(susUsuario, { tipo, ...t })
      await admin.from('notificaciones').insert({ user_id: c.r.user_id, tipo, titulo: t.titulo, cuerpo: t.cuerpo, url: t.url })
      enviado[tipo] = fecha
    }
    const { nuevo: _n, ...fila } = c.r
    await admin.from('recordatorios').upsert({ ...fila, enviado })
  }
  return { usuarios: recs.length, candidatos: candidatos.length, enviados }
}

// Recalcula las ligas de quien recibe el aviso del domingo y prepara su texto personalizado
async function textosDomingo(admin: any, userIds: string[]) {
  const textos = new Map<string, { titulo: string; cuerpo: string; url: string }>()
  if (!userIds.length) return textos
  try {
    const suyas: any[] = []
    for (const t of trozos(userIds)) suyas.push(...await todas((a, b) => admin.from('miembros_liga').select('liga_id, user_id').in('user_id', t).order('liga_id').order('user_id').range(a, b)))
    const ligaIds = [...new Set(suyas.map((m) => m.liga_id))]
    if (!ligaIds.length) return textos
    // Puntos al minuto: se recalculan todos los miembros de esas ligas antes de comparar
    const todos: any[] = []
    for (const t of trozos(ligaIds)) todos.push(...await todas((a, b) => admin.from('miembros_liga').select('user_id').in('liga_id', t).order('liga_id').order('user_id').range(a, b)))
    const semana = lunesDe(hoyMadrid())
    await calcularYGuardar(admin, [...new Set(todos.map((m) => m.user_id))])
    const rankings = await rankingsDe(admin, ligaIds, semana)
    for (const uid of userIds) {
      const opciones = suyas.filter((m) => m.user_id === uid).map((m) => {
        const r = rankings.get(m.liga_id)
        return { liga: r?.nombre ?? '', liga_id: m.liga_id, sit: r ? situacion(r.filas, uid) : null }
      })
      const mejor = elegirLigaDomingo(opciones)
      if (mejor) textos.set(uid, { ...textoDomingo(mejor), url: `/ligas/${mejor.liga_id}` })
    }
  } catch (e) {
    console.log('aviso domingo: se usa el texto genérico', String(e))
  }
  return textos
}

// Envía los push de competición que dejó "cierre-diario" (solo de 9:00 a 22:00, hora de España)
async function pushPendientes(admin: any, enviar: (subs: any[], aviso: any) => Promise<number>) {
  const { minutos } = horaLocal(new Date(), 'Europe/Madrid')
  if (minutos < 9 * 60 || minutos >= 22 * 60) return { pendientes: 'fuera de horario' }
  const pendientes = await todas((a, b) => admin.from('notificaciones').select('id, user_id, tipo, titulo, cuerpo, url, creado_en')
    .eq('push_pendiente', true).order('creado_en').range(a, b))
  if (!pendientes.length) return { pendientes: 0 }
  const limite = Date.now() - 36 * 3600 * 1000 // uno muy antiguo ya no tiene sentido enviarlo
  let enviados = 0
  for (const t of trozos(pendientes)) {
    const subs = await todas((a, b) => admin.from('suscripciones_push').select('*').in('user_id', [...new Set(t.map((n) => n.user_id))]).order('id').range(a, b))
    for (const n of t) {
      if (new Date(n.creado_en).getTime() < limite) continue
      const suyas = subs.filter((s) => s.user_id === n.user_id)
      if (suyas.length) enviados += await enviar(suyas, { tipo: n.tipo, titulo: n.titulo, cuerpo: n.cuerpo, url: n.url ?? '/ligas' })
    }
    const { error } = await admin.from('notificaciones').update({ push_pendiente: false }).in('id', t.map((n) => n.id))
    if (error) throw error
  }
  return { pendientes: pendientes.length, enviados }
}

// =====================================================================
// CASTA · Función del servidor "enviar-recordatorios"
// - Cada 15 minutos la llama el reloj de la base de datos (pg_cron) con una clave secreta
//   y envía los avisos que tocan: hora de entrenar, apuntar comidas y cierre de semana.
// - Un usuario con sesión puede llamarla con { prueba: true } para recibir un aviso de prueba.
// Las claves VAPID están en Vault (casta_vapid_privada / casta_vapid_publica), nunca en el código.
// Al desplegar se copia lib/recordatorios.js
// =====================================================================
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'
import { avisosPendientes, TEXTOS } from './lib/recordatorios.js'

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret' }
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

function claveServidor(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (legacy) return legacy
  try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default } catch { return '' }
}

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
    const secreto = async (n: string) => {
      const { data, error } = await admin.rpc('secreto_interno', { p_nombre: n })
      if (error) throw error
      return data as string
    }
    const vapid = { subject: 'https://casta-khaki.vercel.app', publicKey: await secreto('casta_vapid_publica'), privateKey: await secreto('casta_vapid_privada') }

    // Envía un aviso a todos los dispositivos de un usuario. Borra los que ya no existen.
    async function enviar(subs: any[], aviso: { titulo: string; cuerpo: string; url: string; tipo: string }) {
      let ok = 0
      for (const s of subs) {
        const d = webpush.generateRequestDetails(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify(aviso),
          { TTL: 4 * 3600, urgency: 'normal', topic: aviso.tipo, vapidDetails: vapid },
        )
        try {
          const r = await fetch(d.endpoint, { method: d.method, headers: d.headers, body: d.body })
          if (r.status === 404 || r.status === 410) await admin.from('suscripciones_push').delete().eq('id', s.id)
          else if (r.ok) ok++
          else console.log('push', r.status, await r.text())
        } catch (e) { console.log('push error', String(e)) }
      }
      return ok
    }

    const esCron = req.headers.get('x-cron-secret')
    if (esCron) {
      if (esCron !== await secreto('casta_cron')) return json({ error: 'Clave incorrecta' }, 401)
      return json(await ronda(admin, enviar))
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

  let enviados = 0
  for (const c of candidatos) {
    const { tipos, fecha } = avisosPendientes(c.r, ahora, hecho.get(c.r.user_id) ?? {})
    if (!tipos.length) continue
    const enviado = { ...(c.r.enviado ?? {}) }
    for (const tipo of tipos) {
      const t = (TEXTOS as any)[tipo]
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

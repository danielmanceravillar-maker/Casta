// =====================================================================
// CASTA · Función del servidor "calcular-puntos"
// Calcula en el SERVIDOR (no en el móvil, para que nadie pueda inventarse puntos)
// la puntuación de la semana actual y la anterior del usuario y de todos sus
// compañeros de liga, usando el mismo motor que la app (src/lib/puntuacion/motor.js).
// Al desplegar se copian junto a este archivo: lib/puntos.ts (de functions/_compartido),
// lib/puntuacion/motor.js y lib/calculos/fuerza.js
// =====================================================================
import { createClient } from 'npm:@supabase/supabase-js@2'
import { calcularYGuardar } from './lib/puntos.ts'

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
    const { data: mias, error: e1 } = await admin.from('miembros_liga').select('liga_id').eq('user_id', user.id)
    if (e1) throw e1
    const ligas = (mias ?? []).map((m) => m.liga_id)
    const { data: comp, error: e2 } = ligas.length ? await admin.from('miembros_liga').select('user_id').in('liga_id', ligas) : { data: [], error: null }
    if (e2) throw e2
    const ids = [...new Set([user.id, ...(comp ?? []).map((c) => c.user_id)])]

    const { semana } = await calcularYGuardar(admin, ids)
    return json({ ok: true, usuarios: ids.length, semana })
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 500)
  }
})

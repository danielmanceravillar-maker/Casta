// =====================================================================
// CASTA · Función del servidor "cierre-diario"
// Cada noche (pg_cron, 03:15 UTC) y con la clave secreta casta_cron:
//  1) calcula la semana actual y la anterior de TODAS las personas que están en alguna liga
//     (mismo motor que la app), aunque nadie de esa liga haya abierto la app;
//  2) cierra las temporadas vencidas (medallas) y abre la siguiente.
// Al desplegar se copian: lib/puntos.ts (de functions/_compartido), lib/puntuacion/motor.js y lib/calculos/fuerza.js
// =====================================================================
import { createClient } from 'npm:@supabase/supabase-js@2'
import { calcularYGuardar, todas } from './lib/puntos.ts'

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
    const miembros = await todas((a, b) => admin.from('miembros_liga').select('user_id').order('liga_id').order('user_id').range(a, b))
    const ids = [...new Set(miembros.map((m) => m.user_id))]
    const { semana, filas } = await calcularYGuardar(admin, ids)

    // 2) Temporadas vencidas: medallas y temporada nueva
    const { data: cerradas, error: eT } = await admin.rpc('cerrar_temporadas_vencidas')
    if (eT) throw eT

    const resumen = { ok: true, semana, usuarios: ids.length, filas: filas.length, temporadas_cerradas: cerradas ?? 0, segundos: Math.round((Date.now() - inicio) / 100) / 10 }
    console.log('cierre-diario', JSON.stringify(resumen))
    return json(resumen)
  } catch (e) {
    console.error('cierre-diario', e)
    return json({ error: String((e as Error).message ?? e) }, 500)
  }
})

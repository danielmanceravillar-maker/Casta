// =====================================================================
// CASTA · Envío de avisos push (web-push) desde el servidor (código compartido)
// Lo usa "enviar-recordatorios". Las claves VAPID están en Vault, nunca en el código.
// Al desplegar se copia como lib/push.ts. Este archivo es el original.
// =====================================================================
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

export type Aviso = { titulo: string; cuerpo: string; url: string; tipo: string }

/** Devuelve una función que envía un aviso a todos los dispositivos de un usuario y borra los que ya no existen. */
export async function crearEnviador(admin: SupabaseClient) {
  const secreto = async (n: string) => {
    const { data, error } = await admin.rpc('secreto_interno', { p_nombre: n })
    if (error) throw error
    return data as string
  }
  const vapid = { subject: 'https://casta-khaki.vercel.app', publicKey: await secreto('casta_vapid_publica'), privateKey: await secreto('casta_vapid_privada') }

  return async function enviar(subs: any[], aviso: Aviso) {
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
}

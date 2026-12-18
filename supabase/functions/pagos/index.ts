// =====================================================================
// CASTA · Función "pagos" (Stripe). La llama la app con la sesión del usuario.
// Acciones: estado (admin) · checkout · portal · cancelar · reactivar · cancelar_ya
// La clave secreta de Stripe vive en los secretos de Supabase, nunca en la app.
// Al desplegar se copia lib/comun.ts
// =====================================================================
import { clienteAdmin, stripe, guardarSuscripcion } from './lib/comun.ts'

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })
const ORIGENES = ['https://casta-khaki.vercel.app', 'http://localhost:5173', 'http://localhost:4173', ...(Deno.env.get('APP_URL') ? [Deno.env.get('APP_URL')!] : [])]

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  try {
    const admin = clienteAdmin()
    const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '')
    const { data: { user } } = await admin.auth.getUser(token)
    if (!user) return json({ error: 'Inicia sesión primero' }, 401)

    const { accion, plan } = await req.json().catch(() => ({}))
    const origen = ORIGENES.includes(req.headers.get('origin') ?? '') ? req.headers.get('origin')! : (Deno.env.get('APP_URL') ?? ORIGENES[0])
    const s = stripe()
    const { data: ajustes } = await admin.from('ajustes_app').select('*').single()
    const { data: susc } = await admin.from('suscripciones').select('*').eq('user_id', user.id).maybeSingle()

    if (accion === 'estado') {
      const { data: esAdmin } = await admin.from('administradores').select('user_id').eq('user_id', user.id).maybeSingle()
      if (!esAdmin) return json({ error: 'Solo el administrador' }, 403)
      const clave = Deno.env.get('STRIPE_SECRET_KEY') ?? ''
      return json({ configurado: Boolean(clave), modo: clave.startsWith('sk_live') || clave.startsWith('rk_live') ? 'live' : 'test', webhook: Boolean(Deno.env.get('STRIPE_WEBHOOK_SECRET')) })
    }
    if (!s) return json({ error: 'Los pagos aún no están configurados.' }, 503)

    if (accion === 'checkout') {
      if (!ajustes?.premium_activo || !ajustes?.pagos_activos) return json({ error: 'Las suscripciones todavía no están abiertas.' }, 403)
      if (!['mensual', 'anual'].includes(plan)) return json({ error: 'Plan no válido' }, 400)
      if (susc && ['trialing', 'active', 'past_due'].includes(susc.estado)) return json({ error: 'Ya tienes Premium.' }, 409)

      // Cliente de Stripe (uno por usuario)
      let cliente = susc?.stripe_customer_id
      if (!cliente) {
        const c = await s.customers.create({ email: user.email, metadata: { user_id: user.id } })
        cliente = c.id
        await admin.from('suscripciones').upsert({ user_id: user.id, stripe_customer_id: cliente, estado: susc?.estado ?? 'ninguna' }, { onConflict: 'user_id' })
      }
      const anual = plan === 'anual'
      const dias = !susc?.prueba_usada && ajustes.dias_prueba > 0 ? ajustes.dias_prueba : 0
      const sesion = await s.checkout.sessions.create({
        mode: 'subscription',
        customer: cliente,
        client_reference_id: user.id,
        locale: 'es',
        allow_promotion_codes: true,
        line_items: [{
          quantity: 1,
          price_data: {
            currency: 'eur',
            unit_amount: anual ? ajustes.precio_anual_cent : ajustes.precio_mensual_cent,
            recurring: { interval: anual ? 'year' : 'month' },
            product_data: { name: `CASTA Premium (${anual ? 'anual' : 'mensual'})` },
          },
        }],
        subscription_data: {
          metadata: { user_id: user.id },
          ...(dias ? { trial_period_days: dias, trial_settings: { end_behavior: { missing_payment_method: 'cancel' } } } : {}),
        },
        metadata: { user_id: user.id },
        success_url: `${origen}/premium?estado=ok`,
        cancel_url: `${origen}/premium?estado=cancelado`,
      })
      return json({ url: sesion.url })
    }

    if (!susc?.stripe_customer_id) return json({ error: 'No tienes ninguna suscripción con tarjeta.' }, 404)

    if (accion === 'portal') {
      const p = await s.billingPortal.sessions.create({ customer: susc.stripe_customer_id, return_url: `${origen}/ajustes`, locale: 'es' })
      return json({ url: p.url })
    }

    if (!susc.stripe_subscription_id) return json({ error: 'No tienes ninguna suscripción activa.' }, 404)
    if (accion === 'cancelar' || accion === 'reactivar') {
      const sub = await s.subscriptions.update(susc.stripe_subscription_id, { cancel_at_period_end: accion === 'cancelar' })
      await guardarSuscripcion(admin, user.id, sub)
      return json({ ok: true })
    }
    if (accion === 'cancelar_ya') { // al borrar la cuenta
      const sub = await s.subscriptions.cancel(susc.stripe_subscription_id)
      await guardarSuscripcion(admin, user.id, sub)
      return json({ ok: true })
    }
    return json({ error: 'Acción no válida' }, 400)
  } catch (e) {
    console.log('pagos error', String(e))
    return json({ error: 'No se ha podido completar. Inténtalo de nuevo en un momento.' }, 500)
  }
})

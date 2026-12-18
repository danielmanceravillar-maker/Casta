// =====================================================================
// CASTA · Función "pagos" (Stripe). La llama la app con la sesión del usuario.
// Acciones: estado (admin) · checkout · portal · cancelar · reactivar · cancelar_ya
// Gimnasio Pro (Fase 10): checkout_gimnasio · portal_gimnasio (solo la administración del gimnasio)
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

    const { accion, plan, gimnasio } = await req.json().catch(() => ({}))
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

    // ---------- Gimnasio Pro ----------
    if (accion === 'checkout_gimnasio' || accion === 'portal_gimnasio') {
      if (typeof gimnasio !== 'string' || !/^[0-9a-f-]{36}$/i.test(gimnasio)) return json({ error: 'Gimnasio no válido' }, 400)
      const [{ data: esGen }, { data: esGym }] = await Promise.all([
        admin.from('administradores').select('user_id').eq('user_id', user.id).maybeSingle(),
        admin.from('gimnasio_admins').select('user_id').eq('user_id', user.id).eq('gimnasio_id', gimnasio).maybeSingle(),
      ])
      if (!esGen && !esGym) return json({ error: 'Solo la administración del gimnasio' }, 403)
      const { data: gym } = await admin.from('gimnasios').select('id, nombre').eq('id', gimnasio).maybeSingle()
      if (!gym) return json({ error: 'Gimnasio no encontrado' }, 404)
      const { data: sg } = await admin.from('suscripciones_gimnasio').select('*').eq('gimnasio_id', gimnasio).maybeSingle()
      const volver = `${origen}/gimnasios/${gimnasio}/admin`

      if (accion === 'portal_gimnasio') {
        if (!sg?.stripe_customer_id) return json({ error: 'Este gimnasio no tiene suscripción con tarjeta.' }, 404)
        const p = await s.billingPortal.sessions.create({ customer: sg.stripe_customer_id, return_url: volver, locale: 'es' })
        return json({ url: p.url })
      }
      if (!ajustes?.gimnasios_pro_activo || !ajustes?.pagos_activos) return json({ error: 'El plan Gimnasio Pro todavía no está abierto.' }, 403)
      if (sg && sg.origen === 'stripe' && ['trialing', 'active', 'past_due'].includes(sg.estado)) return json({ error: 'Este gimnasio ya tiene Pro.' }, 409)

      let cliente = sg?.stripe_customer_id
      if (!cliente) {
        const c = await s.customers.create({ email: user.email, name: gym.nombre, metadata: { gimnasio_id: gimnasio } })
        cliente = c.id
        // Si tenía Pro de regalo se conserva hasta que el webhook confirme el pago
        if (sg) await admin.from('suscripciones_gimnasio').update({ stripe_customer_id: cliente }).eq('gimnasio_id', gimnasio)
        else await admin.from('suscripciones_gimnasio').insert({ gimnasio_id: gimnasio, stripe_customer_id: cliente, estado: 'ninguna' })
      }
      const dias = !sg?.prueba_usada && ajustes.dias_prueba_gimnasio > 0 ? ajustes.dias_prueba_gimnasio : 0
      const sesion = await s.checkout.sessions.create({
        mode: 'subscription',
        customer: cliente,
        locale: 'es',
        allow_promotion_codes: true,
        billing_address_collection: 'required',
        tax_id_collection: { enabled: true },
        customer_update: { name: 'auto', address: 'auto' },
        line_items: [{
          quantity: 1,
          price_data: {
            currency: 'eur',
            unit_amount: ajustes.precio_gimnasio_cent,
            recurring: { interval: 'month' },
            product_data: { name: `CASTA Gimnasio Pro (${gym.nombre})`.slice(0, 120) },
          },
        }],
        subscription_data: {
          metadata: { gimnasio_id: gimnasio, pagado_por: user.id },
          ...(dias ? { trial_period_days: dias, trial_settings: { end_behavior: { missing_payment_method: 'cancel' } } } : {}),
        },
        metadata: { gimnasio_id: gimnasio },
        success_url: `${volver}?pro=ok`,
        cancel_url: `${volver}?pro=cancelado`,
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

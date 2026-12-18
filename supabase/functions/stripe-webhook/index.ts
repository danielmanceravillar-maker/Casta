// =====================================================================
// CASTA · Función "stripe-webhook": Stripe avisa aquí de cada cambio
// (pago hecho, renovación, fallo de cobro, cancelación) y actualizamos "suscripciones".
// Solo acepta mensajes firmados por Stripe (STRIPE_WEBHOOK_SECRET).
// Al desplegar se copia lib/comun.ts
// =====================================================================
import Stripe from 'npm:stripe@23.4.0'
import { clienteAdmin, stripe, guardarSuscripcion } from './lib/comun.ts'

const cripto = Stripe.createSubtleCryptoProvider()

Deno.serve(async (req) => {
  const s = stripe()
  const secreto = Deno.env.get('STRIPE_WEBHOOK_SECRET')
  if (!s || !secreto) return new Response('Stripe no configurado', { status: 503 })

  let evento: Stripe.Event
  try {
    evento = await s.webhooks.constructEventAsync(await req.text(), req.headers.get('Stripe-Signature') ?? '', secreto, undefined, cripto)
  } catch (e) {
    console.log('firma no válida', String(e))
    return new Response('Firma no válida', { status: 400 })
  }

  const admin = clienteAdmin()
  const { data: visto } = await admin.from('eventos_stripe').select('id').eq('id', evento.id).maybeSingle()
  if (visto) return new Response('ya procesado', { status: 200 })

  // ¿De qué usuario es? Primero por los metadatos, si no por el cliente de Stripe
  async function usuarioDe(sub: Stripe.Subscription, pista?: string | null) {
    if (pista) return pista
    if (sub.metadata?.user_id) return sub.metadata.user_id
    const cliente = typeof sub.customer === 'string' ? sub.customer : sub.customer.id
    const { data } = await admin.from('suscripciones').select('user_id').eq('stripe_customer_id', cliente).maybeSingle()
    return data?.user_id ?? null
  }

  try {
    if (evento.type === 'checkout.session.completed') {
      const sesion = evento.data.object as Stripe.Checkout.Session
      if (sesion.mode === 'subscription' && sesion.subscription) {
        const sub = await s.subscriptions.retrieve(String(sesion.subscription))
        const uid = await usuarioDe(sub, sesion.client_reference_id)
        if (uid) await guardarSuscripcion(admin, uid, sub)
      }
    } else if (evento.type.startsWith('customer.subscription.')) {
      // Se vuelve a leer de Stripe para tener siempre el estado más reciente
      const sub = await s.subscriptions.retrieve((evento.data.object as Stripe.Subscription).id)
      const uid = await usuarioDe(sub)
      if (uid) await guardarSuscripcion(admin, uid, sub)
      else console.log('suscripción sin usuario', sub.id)
    } else if (evento.type === 'invoice.payment_failed' || evento.type === 'invoice.paid') {
      const factura: any = evento.data.object
      const idSub = factura.subscription ?? factura.parent?.subscription_details?.subscription
      if (idSub) {
        const sub = await s.subscriptions.retrieve(String(idSub))
        const uid = await usuarioDe(sub)
        if (uid) await guardarSuscripcion(admin, uid, sub)
      }
    }
    await admin.from('eventos_stripe').insert({ id: evento.id, tipo: evento.type })
    return new Response('ok', { status: 200 })
  } catch (e) {
    console.log('webhook error', evento.type, String(e))
    return new Response('error', { status: 500 }) // Stripe lo reintentará
  }
})

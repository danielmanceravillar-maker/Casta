// =====================================================================
// CASTA · Función "stripe-webhook": Stripe avisa aquí de cada cambio
// (pago hecho, renovación, fallo de cobro, cancelación) y actualizamos "suscripciones" (personas) o "suscripciones_gimnasio" (Gimnasio Pro).
// Solo acepta mensajes firmados por Stripe (STRIPE_WEBHOOK_SECRET).
// Al desplegar se copia lib/comun.ts
// =====================================================================
import Stripe from 'npm:stripe@23.4.0'
import { clienteAdmin, stripe, guardarSegunDueno } from './lib/comun.ts'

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

  try {
    if (evento.type === 'checkout.session.completed') {
      const sesion = evento.data.object as Stripe.Checkout.Session
      if (sesion.mode === 'subscription' && sesion.subscription) {
        const sub = await s.subscriptions.retrieve(String(sesion.subscription))
        const esGym = Boolean(sub.metadata?.gimnasio_id || sesion.metadata?.gimnasio_id)
        await guardarSegunDueno(admin, sub, esGym ? null : sesion.client_reference_id)
      }
    } else if (evento.type.startsWith('customer.subscription.')) {
      // Se vuelve a leer de Stripe para tener siempre el estado más reciente
      const sub = await s.subscriptions.retrieve((evento.data.object as Stripe.Subscription).id)
      await guardarSegunDueno(admin, sub)
    } else if (evento.type === 'invoice.payment_failed' || evento.type === 'invoice.paid') {
      const factura: any = evento.data.object
      const idSub = factura.subscription ?? factura.parent?.subscription_details?.subscription
      if (idSub) {
        const sub = await s.subscriptions.retrieve(String(idSub))
        await guardarSegunDueno(admin, sub)
      }
    }
    await admin.from('eventos_stripe').insert({ id: evento.id, tipo: evento.type })
    return new Response('ok', { status: 200 })
  } catch (e) {
    console.log('webhook error', evento.type, String(e))
    return new Response('error', { status: 500 }) // Stripe lo reintentará
  }
})

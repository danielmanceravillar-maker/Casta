// Utilidades compartidas por "pagos" y "stripe-webhook" (se copian en lib/ al desplegar)
import Stripe from 'npm:stripe@23.4.0'
import { createClient, SupabaseClient } from 'npm:@supabase/supabase-js@2'

export function claveServidor(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (legacy) return legacy
  try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default } catch { return '' }
}

export const clienteAdmin = () => createClient(Deno.env.get('SUPABASE_URL')!, claveServidor(), { auth: { persistSession: false } })

// Las claves de Stripe se guardan en Supabase → Edge Functions → Secrets (nunca en el código)
export function stripe(): Stripe | null {
  const clave = Deno.env.get('STRIPE_SECRET_KEY')
  if (!clave) return null
  return new Stripe(clave, { httpClient: Stripe.createFetchHttpClient() })
}

// Convierte una suscripción de Stripe en la fila de nuestra tabla "suscripciones"
export function filaDeSuscripcion(sub: Stripe.Subscription) {
  const item: any = sub.items?.data?.[0]
  const s: any = sub
  const finPeriodo = s.current_period_end ?? item?.current_period_end
  const iso = (t?: number | null) => (t ? new Date(t * 1000).toISOString() : null)
  return {
    estado: sub.status,
    plan: item?.price?.recurring?.interval === 'year' ? 'anual' : 'mensual',
    origen: 'stripe',
    stripe_customer_id: typeof sub.customer === 'string' ? sub.customer : sub.customer.id,
    stripe_subscription_id: sub.id,
    fin_periodo: iso(sub.status === 'canceled' ? (sub.ended_at ?? finPeriodo) : finPeriodo),
    fin_prueba: iso(sub.trial_end),
    cancela_al_final: Boolean(sub.cancel_at_period_end || sub.cancel_at),
    actualizado_en: new Date().toISOString(),
    ...(sub.trial_start ? { prueba_usada: true } : {}),
  }
}

export async function guardarSuscripcion(admin: SupabaseClient, userId: string, sub: Stripe.Subscription) {
  const { error } = await admin.from('suscripciones').upsert({ user_id: userId, ...filaDeSuscripcion(sub) }, { onConflict: 'user_id' })
  if (error) throw error
}

import { supabase } from '../../lib/supabase.js'

// Llama a la función del servidor que habla con Stripe (la clave secreta nunca está en la app)
export async function pagos(accion, datos = {}) {
  const { data, error } = await supabase.functions.invoke('pagos', { body: { accion, ...datos } })
  if (error) {
    let mensaje = error.message
    try { mensaje = (await error.context.json()).error ?? mensaje } catch { /* sin cuerpo */ }
    throw new Error(mensaje)
  }
  return data
}

export const irAPagar = async (plan) => { const { url } = await pagos('checkout', { plan }); window.location.href = url }
export const abrirPortal = async () => { const { url } = await pagos('portal'); window.location.href = url }

// Gimnasio Pro: el pago lo hace la administración del gimnasio
export const pagarGimnasio = async (gimnasio) => { const { url } = await pagos('checkout_gimnasio', { gimnasio }); window.location.href = url }
export const portalGimnasio = async (gimnasio) => { const { url } = await pagos('portal_gimnasio', { gimnasio }); window.location.href = url }

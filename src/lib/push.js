import { supabase } from './supabase.js'

// Clave pública de los avisos (VAPID). Es pública a propósito: la privada está solo en el servidor.
export const VAPID_PUBLICA = 'BIPzTniCUIk8xXqMZIrSMMX1wMzj8shNW5P07Y-vTRoCXSJ_7JnaVa0z-w272qNglsmY5cNKMGldtNDPhe_Bi00'

export const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const estaInstalada = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true

// ¿Puede este navegador recibir avisos? En iPhone solo si la app está instalada en la pantalla de inicio.
export function soportaAvisos() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return { ok: false, motivo: esIOS() && !estaInstalada() ? 'instalar' : 'navegador' }
  }
  return { ok: true }
}

function claveABytes(base64) {
  const relleno = '='.repeat((4 - (base64.length % 4)) % 4)
  const b64 = (base64 + relleno).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
}

async function registro() {
  const reg = await navigator.serviceWorker.getRegistration()
  if (reg) return reg
  return navigator.serviceWorker.ready
}

// Estado en este dispositivo: 'activos' | 'apagados' | 'bloqueados' | 'no-soportado'
export async function estadoAvisos() {
  if (!soportaAvisos().ok) return 'no-soportado'
  if (Notification.permission === 'denied') return 'bloqueados'
  const reg = await navigator.serviceWorker.getRegistration()
  const sub = await reg?.pushManager.getSubscription()
  return sub && Notification.permission === 'granted' ? 'activos' : 'apagados'
}

// Pide permiso y guarda este dispositivo para recibir avisos
export async function activarAvisos() {
  const permiso = await Notification.requestPermission()
  if (permiso !== 'granted') return { error: permiso === 'denied' ? 'bloqueados' : 'cancelado' }
  const reg = await registro()
  let sub = await reg.pushManager.getSubscription()
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: claveABytes(VAPID_PUBLICA) })
  const j = sub.toJSON()
  const { error } = await supabase.from('suscripciones_push').upsert({
    endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth,
    dispositivo: navigator.userAgent.slice(0, 200),
  }, { onConflict: 'endpoint' })
  if (error) return { error: error.message }
  return { ok: true }
}

export async function desactivarAvisos() {
  const reg = await navigator.serviceWorker.getRegistration()
  const sub = await reg?.pushManager.getSubscription()
  if (sub) {
    await supabase.from('suscripciones_push').delete().eq('endpoint', sub.endpoint)
    await sub.unsubscribe()
  }
}

export async function avisoDePrueba() {
  const { data, error } = await supabase.functions.invoke('enviar-recordatorios', { body: { prueba: true } })
  if (error) return { error: 'No se pudo enviar. Inténtalo en un momento.' }
  return data
}

// ---------- Horarios de los recordatorios ----------
export const RECORDATORIOS_POR_DEFECTO = {
  entreno: true, entreno_hora: '19:00', entreno_dias: [1, 2, 3, 4, 5],
  comida: true, comida_hora: '21:30', semana: true, semana_hora: '19:00',
}

export async function leerRecordatorios() {
  const { data } = await supabase.from('recordatorios').select('*').maybeSingle()
  return { ...RECORDATORIOS_POR_DEFECTO, ...(data ?? {}) }
}

export async function guardarRecordatorios(cambios) {
  const zona = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Madrid'
  const { enviado: _e, user_id: _u, actualizado_en: _a, ...resto } = cambios
  const { data: { session } } = await supabase.auth.getSession()
  const { error } = await supabase.from('recordatorios').upsert({ ...resto, user_id: session.user.id, zona, actualizado_en: new Date().toISOString() })
  return error?.message ?? null
}

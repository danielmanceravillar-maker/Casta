// Retos patrocinados (Fase 10). Unirse, progreso y eventos pasan por funciones del servidor.
import { supabase } from '../../lib/supabase.js'

const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data }

export const TIPOS = {
  entrenos: { texto: 'Entrenos', unidad: 'entrenos', frase: (n) => `Completa ${n} entrenos` },
  dias: { texto: 'Días entrenados', unidad: 'días', frase: (n) => `Entrena ${n} días distintos` },
  series: { texto: 'Series', unidad: 'series', frase: (n) => `Haz ${n} series` },
  volumen: { texto: 'Volumen (kg)', unidad: 'kg', frase: (n) => `Mueve ${Number(n).toLocaleString('es-ES')} kg en total` },
}

export const misRetos = async () => ok(await supabase.rpc('mis_retos')) ?? []
export const unirse = async (retoId, aceptaContacto) => ok(await supabase.rpc('unirse_reto', { p_reto: retoId, p_acepta_contacto: aceptaContacto }))
export const salir = async (retoId, userId) => ok(await supabase.from('participaciones_reto').delete().eq('reto_id', retoId).eq('user_id', userId))
/** Cuenta una vista o un clic (una vez por persona y día; sirve para el informe del patrocinador). */
export const evento = (retoId, tipo) => supabase.rpc('registrar_evento_reto', { p_reto: retoId, p_tipo: tipo }).then(() => {}, () => {})

// ---- Administración (solo el administrador general) ----
export const patrocinadores = async () => ok(await supabase.from('patrocinadores').select('*').order('nombre'))
export const guardarPatrocinador = async ({ id, ...datos }) =>
  ok(await (id ? supabase.from('patrocinadores').update(datos).eq('id', id) : supabase.from('patrocinadores').insert(datos)).select().single())
export const borrarPatrocinador = async (id) => ok(await supabase.from('patrocinadores').delete().eq('id', id))
export async function subirLogoPatrocinador(id, archivo) {
  const ext = archivo.name.split('.').pop().toLowerCase()
  const ruta = `${id}/logo.${ext}`
  ok(await supabase.storage.from('logos').upload(ruta, archivo, { upsert: true, contentType: archivo.type }))
  return `${supabase.storage.from('logos').getPublicUrl(ruta).data.publicUrl}?v=${Date.now()}`
}

export const retos = async () => ok(await supabase.from('retos_patrocinados').select('*, patrocinadores(nombre, color, logo_url)').order('creado_en', { ascending: false }))
export const guardarReto = async ({ id, patrocinadores: _p, creado_en: _c, ...datos }) =>
  ok(await (id ? supabase.from('retos_patrocinados').update(datos).eq('id', id) : supabase.from('retos_patrocinados').insert(datos)).select().single())
export const borrarReto = async (id) => ok(await supabase.from('retos_patrocinados').delete().eq('id', id))
export const metricas = async (id) => ok(await supabase.rpc('metricas_reto', { p_reto: id }))
export const ganadores = async (id) => ok(await supabase.rpc('ganadores_reto', { p_reto: id }))

/** Días que faltan (0 = hoy es el último día). */
export function diasRestantes(fin, hoy = new Date()) {
  const f = new Date(`${fin}T23:59:59`)
  return Math.max(0, Math.ceil((f - hoy) / 864e5) - 1)
}

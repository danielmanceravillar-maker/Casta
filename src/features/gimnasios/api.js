// Acceso a datos de la liga de gimnasios (Supabase)
import { supabase } from '../../lib/supabase.js'

const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data }
export const PENDIENTE_GIM = 'casta.unirseGimnasio'

/** Pide al servidor que recalcule la clasificación de la provincia (si hace >5 min). */
export async function recalcularProvincia(provinciaId, forzar = false) {
  const { error } = await supabase.functions.invoke('ranking-gimnasios', { body: { provincia_id: provinciaId, forzar } })
  if (error) console.warn('No se pudo recalcular la clasificación', error)
}

export const provincias = async () => ok(await supabase.from('provincias_estado').select('*').order('orden').order('nombre'))
export async function miPerfilGimnasio(userId) {
  return ok(await supabase.from('perfiles').select('gimnasio_id, gimnasio_desde, provincia_id, visibilidad').eq('id', userId).single())
}
export const gimnasiosDe = async (provinciaId) =>
  ok(await supabase.from('gimnasios').select('id, nombre, logo_url, direccion, provincia_id').eq('provincia_id', provinciaId).eq('activo', true).order('nombre'))
export const gimnasio = async (id) => ok(await supabase.from('gimnasios').select('*, provincias(nombre)').eq('id', id).single())

export const puntuaciones = async (gymIds) =>
  ok(await supabase.from('puntuaciones_gimnasio').select('*').in('gimnasio_id', gymIds).order('semana_inicio', { ascending: false }))
export const tops = async (gymId, semana) =>
  ok(await supabase.from('tops_gimnasio').select('*').eq('gimnasio_id', gymId).eq('semana_inicio', semana).order('puesto'))

export const unirse = async (codigo) => ok(await supabase.rpc('unirse_gimnasio', { p_codigo: codigo.trim().toUpperCase() }))
export async function salir(userId) {
  const { error } = await supabase.from('perfiles').update({ gimnasio_id: null }).eq('id', userId)
  if (error) throw new Error(error.message.includes('30 días') ? 'Solo puedes cambiar de gimnasio cada 30 días.' : error.message)
}

export const administro = async (gymId) => ok(await supabase.rpc('administro_gimnasio', { p_gim: gymId }))
export async function codigo(gymId) {
  return ok(await supabase.from('gimnasio_codigos').select('codigo, actualizado_en').eq('gimnasio_id', gymId).maybeSingle())
}
export const regenerarCodigo = async (gymId) => ok(await supabase.rpc('regenerar_codigo_gimnasio', { p_gim: gymId }))
export const estadisticas = async (gymId) => ok(await supabase.rpc('estadisticas_gimnasio', { p_gim: gymId }))
export const recordsGimnasio = async (gymId) => ok(await supabase.rpc('records_gimnasio', { p_gim: gymId }))
export const anularSerie = async (serieId, motivo) => ok(await supabase.rpc('anular_serie_gimnasio', { p_serie: serieId, p_motivo: motivo }))
export const asignarAdmin = async (gymId, email) => ok(await supabase.rpc('asignar_admin_gimnasio', { p_gim: gymId, p_email: email }))
export const borrarDatosPrueba = async () => ok(await supabase.rpc('borrar_datos_prueba'))

export async function crearGimnasio(datos) {
  return ok(await supabase.from('gimnasios').insert(datos).select().single())
}
export const editarGimnasio = async (id, cambios) => ok(await supabase.from('gimnasios').update(cambios).eq('id', id).select().single())
export const borrarGimnasio = async (id) => ok(await supabase.from('gimnasios').delete().eq('id', id))

export async function subirLogo(gymId, archivo) {
  const ext = archivo.name.split('.').pop().toLowerCase()
  const ruta = `${gymId}/logo.${ext}`
  ok(await supabase.storage.from('logos').upload(ruta, archivo, { upsert: true, contentType: archivo.type }))
  const url = `${supabase.storage.from('logos').getPublicUrl(ruta).data.publicUrl}?v=${Date.now()}`
  return editarGimnasio(gymId, { logo_url: url })
}

/** Enlace temporal (1 hora) para ver un vídeo privado. */
export async function urlVideo(ruta) {
  return ok(await supabase.storage.from('videos').createSignedUrl(ruta, 3600)).signedUrl
}

// ---- Gimnasio Pro (Fase 10) ----
export const esPro = async (gymId) => ok(await supabase.rpc('gimnasio_pro', { p_gim: gymId }))
export const suscripcionGimnasio = async (gymId) =>
  ok(await supabase.from('suscripciones_gimnasio').select('*').eq('gimnasio_id', gymId).maybeSingle())
export const ligaInterna = async (gymId, desde) => ok(await supabase.rpc('liga_interna_gimnasio', { p_gim: gymId, p_desde: desde }))
export const estadisticasPro = async (gymId) => ok(await supabase.rpc('estadisticas_pro_gimnasio', { p_gim: gymId }))
export const regalarPro = async (gymId, dias) => ok(await supabase.rpc('regalar_pro_gimnasio', { p_gim: gymId, p_dias: dias }))
export async function editarMarca(gymId, cambios) {
  const { data, error } = await supabase.from('gimnasios').update(cambios).eq('id', gymId).select().single()
  if (error) throw new Error(error.message.includes('Gimnasio Pro') ? 'La marca personalizada es del plan Gimnasio Pro.' : error.message)
  return data
}

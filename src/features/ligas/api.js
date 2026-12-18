// Acceso a datos de las ligas (Supabase)
import { supabase } from '../../lib/supabase.js'

const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data }

/** Pide al servidor que recalcule los puntos (los míos y los de mis compañeros de liga). */
export async function recalcularPuntos() {
  const { error } = await supabase.functions.invoke('calcular-puntos', { method: 'POST' })
  if (error) console.warn('No se pudieron recalcular los puntos', error)
}

export async function misLigas(userId) {
  const filas = ok(await supabase.from('miembros_liga').select('rol, ligas(id, nombre, codigo, creador_id, max_miembros, creado_en)').eq('user_id', userId))
  return filas.map((f) => ({ ...f.ligas, rol: f.rol }))
}

export async function crearLiga(nombre, userId) {
  return ok(await supabase.from('ligas').insert({ nombre: nombre.trim(), creador_id: userId }).select().single())
}

export async function unirse(codigo) {
  return ok(await supabase.rpc('unirse_liga', { p_codigo: codigo }))
}

export async function cargarLiga(id) {
  const temporadaId = ok(await supabase.rpc('asegurar_temporada', { p_liga: id }))
  const [liga, miembros, temporadas] = await Promise.all([
    supabase.from('ligas').select('*').eq('id', id).single().then(ok),
    supabase.from('miembros_liga').select('user_id, rol, unido_en').eq('liga_id', id).then(ok),
    supabase.from('temporadas').select('*, medallas_temporada(user_id, tipo)').eq('liga_id', id).order('numero', { ascending: false }).then(ok),
  ])
  const perfiles = ok(await supabase.from('perfiles_publicos').select('id, alias, nivel, insignia').in('id', miembros.map((m) => m.user_id)))
  const alias = Object.fromEntries(perfiles.map((p) => [p.id, p.alias]))
  return {
    liga, temporadas, temporada: temporadas.find((t) => t.id === temporadaId),
    miembros: miembros.map((m) => ({ ...m, alias: alias[m.user_id] ?? 'Atleta', nivel: perfiles.find((p) => p.id === m.user_id)?.nivel, insignia: perfiles.find((p) => p.id === m.user_id)?.insignia })),
  }
}

export async function puntuaciones(ids, desde) {
  return ok(await supabase.from('puntuaciones_semanales').select('*').in('user_id', ids).gte('semana_inicio', desde))
}

export async function feed(ligaId) {
  return ok(await supabase.from('feed_liga').select('*, reacciones(user_id, emoji)').eq('liga_id', ligaId)
    .order('creado_en', { ascending: false }).limit(60))
}

export async function reaccionar(feedId, userId, emoji, actual) {
  if (actual === emoji) return ok(await supabase.from('reacciones').delete().eq('feed_id', feedId).eq('user_id', userId))
  return ok(await supabase.from('reacciones').upsert({ feed_id: feedId, user_id: userId, emoji }, { onConflict: 'feed_id,user_id' }))
}

export async function reportar(serieId, ligaId, motivo, userId) {
  const { error } = await supabase.from('reportes').insert({ serie_id: serieId, liga_id: ligaId, motivo, reportado_por: userId })
  if (error) throw new Error(error.message.includes('duplicate') ? 'Ya habías reportado este registro.' : error.message)
}

export const reportesLiga = async (ligaId) => ok(await supabase.rpc('reportes_liga', { p_liga: ligaId }))
export const resolverReporte = async (id, anular) => ok(await supabase.rpc('resolver_reporte', { p_reporte: id, p_anular: anular }))

export async function miComodin(temporadaId, userId) {
  return ok(await supabase.from('comodines').select('fecha').eq('temporada_id', temporadaId).eq('user_id', userId).maybeSingle())
}
export async function usarComodin(temporadaId, userId, fecha) {
  ok(await supabase.from('comodines').insert({ temporada_id: temporadaId, user_id: userId, fecha }))
}

export const salirDeLiga = async (ligaId, userId) => ok(await supabase.from('miembros_liga').delete().eq('liga_id', ligaId).eq('user_id', userId))
export const borrarLiga = async (ligaId) => ok(await supabase.from('ligas').delete().eq('id', ligaId))

/** Publica en el feed de todas mis ligas (por ejemplo, al terminar un entreno). */
export async function publicarEnMisLigas(userId, tipo, datos) {
  const ligas = ok(await supabase.from('miembros_liga').select('liga_id').eq('user_id', userId))
  if (ligas.length) await supabase.from('feed_liga').insert(ligas.map((l) => ({ liga_id: l.liga_id, user_id: userId, tipo, datos })))
}

// Premium del creador: ampliar la liga a más miembros (no cambia cómo se puntúa)
export async function ampliarLiga(ligaId) {
  const { data, error } = await supabase.rpc('ampliar_liga', { p_liga: ligaId })
  if (error) throw new Error(error.message)
  return data
}

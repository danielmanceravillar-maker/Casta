// Acceso a datos de entrenamientos (Supabase). Toda la lógica de base de datos de la Fase 3 está aquí.
import { supabase } from '../../lib/supabase.js'

const CAMPOS_SERIE = 'id, entrenamiento_id, ejercicio_id, orden, peso_kg, peso_corporal_kg, repeticiones, rm_estimado, es_record, marcada_revision, creado_en'
const CAMPOS_EJ = 'id, nombre, grupo_muscular, tipo, usa_peso_corporal, creado_por, activo'

const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data }

export const GRUPOS = ['pecho', 'espalda', 'piernas', 'gluteos', 'hombros', 'brazos', 'core']
export const TIPOS = [
  { valor: 'barra', texto: 'Barra' }, { valor: 'mancuerna', texto: 'Mancuerna' }, { valor: 'maquina', texto: 'Máquina' },
  { valor: 'polea', texto: 'Polea' }, { valor: 'peso_corporal', texto: 'Peso corporal' }, { valor: 'otro', texto: 'Otro' },
]

export async function soyAdmin(userId) {
  const { data } = await supabase.from('administradores').select('user_id').eq('user_id', userId).maybeSingle()
  return Boolean(data)
}

export async function listarEjercicios() {
  return ok(await supabase.from('ejercicios').select(CAMPOS_EJ).eq('activo', true).order('orden').order('nombre'))
}

export async function ejerciciosRecientes() {
  const filas = ok(await supabase.from('series').select('ejercicio_id').order('creado_en', { ascending: false }).limit(100))
  return [...new Set(filas.map((f) => f.ejercicio_id))].slice(0, 8)
}

export async function guardarEjercicio(datos, id) {
  const q = id ? supabase.from('ejercicios').update(datos).eq('id', id) : supabase.from('ejercicios').insert(datos)
  return ok(await q.select(CAMPOS_EJ).single())
}

/** Borra un ejercicio. Si ya tiene series, se archiva (deja de salir) para no perder el historial. */
export async function borrarEjercicio(id) {
  const { error } = await supabase.from('ejercicios').delete().eq('id', id)
  if (error) ok(await supabase.from('ejercicios').update({ activo: false }).eq('id', id))
}

export async function ultimaSerie(ejercicioId) {
  const filas = ok(await supabase.from('series').select('peso_kg, repeticiones').eq('ejercicio_id', ejercicioId)
    .order('creado_en', { ascending: false }).limit(1))
  return filas[0] ?? null
}

export async function crearEntreno(userId) {
  return ok(await supabase.from('entrenamientos').insert({ user_id: userId }).select().single())
}

export async function leerEntreno(id) {
  return ok(await supabase.from('entrenamientos')
    .select(`id, fecha, duracion_min, kcal_estimadas, notas, creado_en, series(${CAMPOS_SERIE}, ejercicios(${CAMPOS_EJ}))`)
    .eq('id', id).order('creado_en', { referencedTable: 'series' }).single())
}

export async function actualizarEntreno(id, cambios) {
  return ok(await supabase.from('entrenamientos').update(cambios).eq('id', id).select().single())
}

export async function borrarEntreno(id) {
  ok(await supabase.from('entrenamientos').delete().eq('id', id))
}

/** Añade una serie y devuelve la fila ya con el récord calculado por la base de datos. */
export async function anadirSerie(fila) {
  const nueva = ok(await supabase.from('series').insert(fila).select('id').single())
  return ok(await supabase.from('series').select(CAMPOS_SERIE).eq('id', nueva.id).single())
}

export async function editarSerie(id, cambios) {
  ok(await supabase.from('series').update(cambios).eq('id', id))
  return ok(await supabase.from('series').select(CAMPOS_SERIE).eq('id', id).single())
}

export async function borrarSerie(id) {
  ok(await supabase.from('series').delete().eq('id', id))
}

export async function historial() {
  return ok(await supabase.from('entrenamientos')
    .select('id, fecha, duracion_min, kcal_estimadas, series(peso_kg, peso_corporal_kg, repeticiones, es_record, ejercicio_id)')
    .order('fecha', { ascending: false }).order('creado_en', { ascending: false }).limit(60))
}

export async function ultimosRecords(limite = 5) {
  return ok(await supabase.from('series').select('id, rm_estimado, creado_en, ejercicios(nombre)')
    .eq('es_record', true).order('creado_en', { ascending: false }).limit(limite))
}

// Acceso a datos de nutrición (Supabase)
import { supabase } from '../../lib/supabase.js'
import { normalizar } from '../../lib/calculos/comida.js'

const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data }
const COLS = 'id, fecha, momento, descripcion, alimento_id, cantidad_g, kcal, proteinas_g, carbohidratos_g, grasas_g, creado_en'

export async function perfilNutricion(userId) {
  return ok(await supabase.from('perfiles').select('sexo, peso_kg, objetivo_kcal, objetivo_proteina_g, aviso_nutricion_en').eq('id', userId).single())
}
export async function aceptarAviso(userId) {
  ok(await supabase.from('perfiles').update({ aviso_nutricion_en: new Date().toISOString() }).eq('id', userId))
}

export async function comidasEntre(desde, hasta) {
  return ok(await supabase.from('comidas').select(COLS).gte('fecha', desde).lte('fecha', hasta).order('creado_en'))
}
export async function anadir(entradas) {
  return ok(await supabase.from('comidas').insert(entradas).select(COLS))
}
export const actualizar = async (id, cambios) => ok(await supabase.from('comidas').update(cambios).eq('id', id).select(COLS).single())
export const borrar = async (id) => ok(await supabase.from('comidas').delete().eq('id', id))

/** Busca alimentos (oficiales + mis propios). Los que empiezan por el texto van primero. */
export async function buscar(texto) {
  const q = normalizar(texto).replace(/[%_,()]/g, ' ').trim()
  if (q.length < 2) return []
  const filas = ok(await supabase.from('alimentos').select('*').ilike('busqueda', `%${q}%`).limit(40))
  return filas.sort((a, b) => (b.busqueda.startsWith(q) - a.busqueda.startsWith(q)) || a.nombre.length - b.nombre.length)
}

/** Últimos alimentos que he usado (para añadir en 2 toques). */
export async function recientes() {
  const filas = ok(await supabase.from('comidas').select('alimento_id, cantidad_g, alimentos(*)').not('alimento_id', 'is', null)
    .order('creado_en', { ascending: false }).limit(80))
  const vistos = new Set(), lista = []
  for (const f of filas) {
    if (!f.alimentos || vistos.has(f.alimento_id)) continue
    vistos.add(f.alimento_id); lista.push({ ...f.alimentos, ultimaCantidad: Number(f.cantidad_g) })
    if (lista.length === 12) break
  }
  return lista
}

export async function crearAlimento(a, userId) {
  return ok(await supabase.from('alimentos').insert({ ...a, creado_por: userId }).select().single())
}

export const favoritas = async () => ok(await supabase.from('comidas_favoritas').select('*').order('creado_en', { ascending: false }))
export async function guardarFavorita(nombre, momento, entradas) {
  const items = entradas.map(({ descripcion, alimento_id, cantidad_g, kcal, proteinas_g, carbohidratos_g, grasas_g }) =>
    ({ descripcion, alimento_id, cantidad_g, kcal, proteinas_g, carbohidratos_g, grasas_g }))
  return ok(await supabase.from('comidas_favoritas').insert({ nombre, momento, items }).select().single())
}
export const borrarFavorita = async (id) => ok(await supabase.from('comidas_favoritas').delete().eq('id', id))

/** Mis puntos de nutrición de una semana (Pilar C). */
export async function puntosSemana(userId, lunes) {
  const { data } = await supabase.from('puntuaciones_semanales').select('nutricion, desglose').eq('user_id', userId).eq('semana_inicio', lunes).maybeSingle()
  return data
}

// ---- Comida por foto con IA (Fase 11) ----
export const misFotosIA = async () => ok(await supabase.rpc('mis_fotos_ia'))

/** Envía la foto (base64 JPEG) a la función del servidor. La foto no se guarda. */
export async function analizarFoto(base64, nota) {
  const { data, error } = await supabase.functions.invoke('foto-comida', { body: { foto: base64, tipo: 'image/jpeg', nota } })
  if (error) {
    let mensaje = 'No se pudo analizar la foto. Prueba otra vez.'
    try { mensaje = (await error.context.json()).error ?? mensaje } catch { /* sin cuerpo */ }
    throw new Error(mensaje)
  }
  return data
}

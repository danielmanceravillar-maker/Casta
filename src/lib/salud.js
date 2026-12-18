// Conexión con Apple Salud (iPhone) y Google Health Connect (Android).
// Solo LEE pasos, calorías activas y sueño. En la web no hace nada.
// El plugin se carga solo dentro de la app nativa, así la web no lo descarga.
import { supabase } from './supabase.js'
import { esNativa, plataforma } from './nativo.js'
import { fechaLocal, sumarDias } from './calculos/progreso.js'

export const TIPOS_SALUD = ['steps', 'calories', 'sleep']
const DIAS_IMPORTAR = 7
const ESTADOS_DORMIDO = new Set(['asleep', 'rem', 'deep', 'light'])

export const nombreSalud = () => (plataforma() === 'ios' ? 'Apple Salud' : 'Health Connect')
export const origenSalud = () => (plataforma() === 'ios' ? 'apple_salud' : 'health_connect')

const plugin = async () => (await import('@capgo/capacitor-health')).Health

/** ¿Este móvil tiene Apple Salud / Health Connect disponible? */
export async function saludDisponible() {
  if (!esNativa()) return { disponible: false, motivo: 'web' }
  try {
    const r = await (await plugin()).isAvailable()
    return { disponible: r.available, motivo: r.reason }
  } catch (e) { return { disponible: false, motivo: String(e) } }
}

/** Abre la pantalla de permisos del móvil. Devuelve los tipos que la persona aceptó. */
export async function pedirPermisoSalud() {
  const r = await (await plugin()).requestAuthorization({ read: TIPOS_SALUD, write: [] })
  localStorage.setItem('casta.salud', 'conectada')
  return r.readAuthorized ?? []
}

export const saludConectada = () => esNativa() && localStorage.getItem('casta.salud') === 'conectada'

// ---------- Cálculos puros (probados en salud.test.js) ----------

/** Buckets diarios de un agregado → { 'AAAA-MM-DD': valor }. La fecha es la del inicio del bucket en hora local. */
export function porDia(buckets) {
  const m = {}
  for (const b of buckets ?? []) {
    const f = fechaLocal(new Date(b.startDate))
    m[f] = (m[f] ?? 0) + (Number(b.value) || 0)
  }
  return m
}

/** Muestras de sueño → horas dormidas por día (el día en que te despiertas). Ignora «en la cama» y «despierto». */
export function suenoPorDia(muestras) {
  const min = {}
  for (const s of muestras ?? []) {
    if (s.sleepState && !ESTADOS_DORMIDO.has(s.sleepState)) continue
    const dur = s.unit === 'minute' ? Number(s.value) : (new Date(s.endDate) - new Date(s.startDate)) / 60000
    if (!(dur > 0)) continue
    const f = fechaLocal(new Date(s.endDate))
    min[f] = (min[f] ?? 0) + dur
  }
  return Object.fromEntries(Object.entries(min).map(([f, m]) => [f, Math.min(24, Math.round((m / 60) * 10) / 10)]))
}

/** Une los tres datos en filas para la tabla actividad_diaria. */
export function filasActividad(userId, { pasos = {}, kcal = {}, sueno = {} }, origen) {
  const fechas = [...new Set([...Object.keys(pasos), ...Object.keys(kcal), ...Object.keys(sueno)])].sort()
  return fechas.map((fecha) => ({
    user_id: userId, fecha, origen,
    ...(pasos[fecha] != null ? { pasos: Math.min(150000, Math.round(pasos[fecha])) } : {}),
    ...(kcal[fecha] != null ? { kcal_quemadas_estimadas: Math.round(kcal[fecha]) } : {}),
    ...(sueno[fecha] != null ? { horas_sueno: sueno[fecha] } : {}),
  }))
}

/** Importa los últimos 7 días a CASTA. Lo del móvil manda sobre lo escrito a mano (es más fiable). */
export async function sincronizarSalud(userId) {
  if (!saludConectada()) return 0
  const H = await plugin()
  const hoy = fechaLocal()
  const desde = new Date(`${sumarDias(hoy, -(DIAS_IMPORTAR - 1))}T00:00:00`).toISOString()
  const hasta = new Date().toISOString()
  const [p, k, s] = await Promise.all([
    H.queryAggregated({ dataType: 'steps', startDate: desde, endDate: hasta, bucket: 'day', aggregation: 'sum' }).catch(() => ({ samples: [] })),
    H.queryAggregated({ dataType: 'calories', startDate: desde, endDate: hasta, bucket: 'day', aggregation: 'sum' }).catch(() => ({ samples: [] })),
    H.readSamples({ dataType: 'sleep', startDate: desde, endDate: hasta, limit: 500, ascending: true }).catch(() => ({ samples: [] })),
  ])
  const nuevas = filasActividad(userId, { pasos: porDia(p.samples), kcal: porDia(k.samples), sueno: suenoPorDia(s.samples) }, origenSalud())
  if (!nuevas.length) return 0
  // Todas las filas con las mismas columnas: lo que el móvil no trae se conserva de lo que ya había
  const { data: antes } = await supabase.from('actividad_diaria').select('fecha, pasos, kcal_quemadas_estimadas, horas_sueno, calidad_sueno')
    .eq('user_id', userId).in('fecha', nuevas.map((f) => f.fecha))
  const previo = Object.fromEntries((antes ?? []).map((a) => [a.fecha, a]))
  const filas = nuevas.map((f) => ({
    pasos: previo[f.fecha]?.pasos ?? null, kcal_quemadas_estimadas: previo[f.fecha]?.kcal_quemadas_estimadas ?? null,
    horas_sueno: previo[f.fecha]?.horas_sueno ?? null, calidad_sueno: previo[f.fecha]?.calidad_sueno ?? null, ...f,
  }))
  const { error } = await supabase.from('actividad_diaria').upsert(filas, { onConflict: 'user_id,fecha' })
  if (error) throw new Error(error.message)
  localStorage.setItem('casta.salud.ultima', new Date().toISOString())
  return filas.length
}

// =====================================================================
// CASTA · Rankings de liga en el servidor (código compartido)
// Lo usan "cierre-diario" (avisos de adelantamiento) y "enviar-recordatorios" (aviso del domingo).
// Al desplegar se copia como lib/ligas.ts junto a lib/puntuacion/competicion.js.
// Este archivo es el original: si lo cambias, vuelve a copiarlo en las dos funciones.
// =====================================================================
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { ordenarLiga } from './puntuacion/competicion.js'
import { todas, trozos } from './puntos.ts'

export type FilaRanking = { user_id: string; alias: string; total: number; puesto: number }

/** Ranking de la semana de cada liga: Map liga_id → { nombre, filas } */
export async function rankingsDe(admin: SupabaseClient, ligaIds: string[], semana: string) {
  const res = new Map<string, { nombre: string; filas: FilaRanking[] }>()
  const ids = [...new Set(ligaIds)]
  if (!ids.length) return res
  const ligas: any[] = [], miembros: any[] = []
  for (const t of trozos(ids)) {
    ligas.push(...await todas((a, b) => admin.from('ligas').select('id, nombre').in('id', t).order('id').range(a, b)))
    miembros.push(...await todas((a, b) => admin.from('miembros_liga').select('liga_id, user_id').in('liga_id', t).order('liga_id').order('user_id').range(a, b)))
  }
  const usuarios = [...new Set(miembros.map((m) => m.user_id))]
  const alias = new Map<string, string>(), totales = new Map<string, number>()
  for (const t of trozos(usuarios)) {
    const [perfiles, puntos] = await Promise.all([
      todas((a, b) => admin.from('perfiles').select('id, alias').in('id', t).order('id').range(a, b)),
      todas((a, b) => admin.from('puntuaciones_semanales').select('user_id, total').in('user_id', t).eq('semana_inicio', semana).order('user_id').range(a, b)),
    ])
    for (const p of perfiles) alias.set(p.id, p.alias ?? 'Atleta')
    for (const p of puntos) totales.set(p.user_id, p.total)
  }
  for (const l of ligas) {
    const suyos = miembros.filter((m) => m.liga_id === l.id).map((m) => ({ user_id: m.user_id, alias: alias.get(m.user_id) }))
    res.set(l.id, { nombre: l.nombre, filas: ordenarLiga(suyos, totales) })
  }
  return res
}

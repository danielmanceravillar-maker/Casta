// Datos para la tarjeta semanal: mis puntos de la semana y mi puesto en cada liga
import { supabase } from '../../lib/supabase.js'
import { lunesDe, sumarDias } from '../../lib/puntuacion/motor.js'
import { ordenarLiga } from '../../lib/puntuacion/competicion.js'
import { hoyMadrid } from '../ligas/fechas.js'
import { resumenSemana } from './resumen.js'

const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data }

/** La última semana terminada (lunes a domingo) */
export const semanaCerrada = () => sumarDias(lunesDe(hoyMadrid()), -7)
export const esLunes = () => new Date(`${hoyMadrid()}T12:00:00Z`).getUTCDay() === 1

export async function cargarResumen(userId, semana = semanaCerrada()) {
  const [perfil, fila, mias] = await Promise.all([
    supabase.from('perfiles').select('alias').eq('id', userId).single().then(ok),
    supabase.from('puntuaciones_semanales').select('total, desglose').eq('user_id', userId).eq('semana_inicio', semana).maybeSingle().then(ok),
    supabase.from('miembros_liga').select('ligas(id, nombre)').eq('user_id', userId).then(ok),
  ])
  const ligas = mias.map((m) => m.ligas).filter(Boolean)
  const conRanking = []
  if (ligas.length) {
    const miembros = ok(await supabase.from('miembros_liga').select('liga_id, user_id').in('liga_id', ligas.map((l) => l.id)))
    const ids = [...new Set(miembros.map((m) => m.user_id))]
    const [perfiles, puntos] = await Promise.all([
      supabase.from('perfiles_publicos').select('id, alias').in('id', ids).then(ok),
      supabase.from('puntuaciones_semanales').select('user_id, total').in('user_id', ids).eq('semana_inicio', semana).then(ok),
    ])
    const alias = new Map(perfiles.map((p) => [p.id, p.alias]))
    const totales = new Map(puntos.map((p) => [p.user_id, p.total]))
    for (const l of ligas) {
      const suyos = miembros.filter((m) => m.liga_id === l.id).map((m) => ({ user_id: m.user_id, alias: alias.get(m.user_id) ?? '' }))
      conRanking.push({ nombre: l.nombre, filas: ordenarLiga(suyos, totales) })
    }
  }
  return resumenSemana({ alias: perfil.alias, semana, fila, ligas: conRanking, userId })
}

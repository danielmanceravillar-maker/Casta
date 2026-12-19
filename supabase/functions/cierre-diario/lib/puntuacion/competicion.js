// =====================================================================
// CASTA · Competición dentro de una liga (puestos, adelantamientos y aviso del domingo)
// Lo usan las funciones del servidor "cierre-diario" y "enviar-recordatorios".
// Mismo orden que la pantalla de Ranking: más puntos de la semana primero y, si empatan, por alias.
// =====================================================================

const puntosTxt = (n) => `${n} ${n === 1 ? 'punto' : 'puntos'}`

/**
 * Ordena a los miembros de una liga por los puntos de la semana.
 * miembros: [{ user_id, alias }] · totales: Map user_id → puntos
 * Devuelve [{ user_id, alias, total, puesto }] con puesto 1, 2, 3…
 */
export function ordenarLiga(miembros, totales) {
  return miembros
    .map((m) => ({ user_id: m.user_id, alias: m.alias ?? '', total: Number(totales.get(m.user_id) ?? 0) }))
    .sort((a, b) => b.total - a.total || a.alias.localeCompare(b.alias))
    .map((m, i) => ({ ...m, puesto: i + 1 }))
}

/**
 * Quién ha bajado de puesto respecto al cálculo anterior (de la MISMA semana) y quién le ha adelantado.
 * antes: Map user_id → puesto anterior · ahora: resultado de ordenarLiga
 * Solo cuenta como adelantamiento si el rival está ahora por encima, antes estaba por debajo
 * (o acaba de entrar) y tiene puntos. Si hay varios, se nombra al que está justo encima.
 */
export function adelantos(antes, ahora) {
  const res = []
  for (const yo of ahora) {
    const previo = antes.get(yo.user_id)
    if (previo == null || yo.puesto <= previo) continue
    const rivales = ahora.filter((o) => o.puesto < yo.puesto && o.total > 0 && o.user_id !== yo.user_id
      && (antes.get(o.user_id) == null || antes.get(o.user_id) > previo))
    if (!rivales.length) continue
    const rival = rivales[rivales.length - 1]
    res.push({ user_id: yo.user_id, puesto: yo.puesto, antes: previo, rival: { user_id: rival.user_id, alias: rival.alias } })
  }
  return res
}

/** Texto del aviso "X te ha adelantado" */
export function textoAdelanto(rivalAlias, liga, puesto) {
  return {
    titulo: `${rivalAlias} te ha adelantado en ${liga}`,
    cuerpo: `Ahora vas ${puesto}º. Un entreno hoy y recuperas el puesto.`,
  }
}

/**
 * Situación de una persona en una liga para el aviso del domingo.
 * Devuelve null si la liga tiene menos de 2 personas.
 */
export function situacion(ordenada, userId) {
  if (ordenada.length < 2) return null
  const yo = ordenada.find((f) => f.user_id === userId)
  if (!yo) return null
  if (yo.puesto === 1) return { puesto: 1, total: yo.total, ventaja: yo.total - ordenada[1].total }
  const encima = ordenada[yo.puesto - 2]
  return { puesto: yo.puesto, total: yo.total, faltan: encima.total - yo.total }
}

/**
 * De todas las ligas de una persona elige la más emocionante para el domingo:
 * primero donde está más cerca de subir un puesto; si va 1º en todas, donde tiene menos ventaja.
 * opciones: [{ liga, sit }] (sit = resultado de situacion)
 */
export function elegirLigaDomingo(opciones) {
  const validas = opciones.filter((o) => o.sit)
  if (!validas.length) return null
  const persiguiendo = validas.filter((o) => o.sit.puesto > 1).sort((a, b) => a.sit.faltan - b.sit.faltan || a.sit.puesto - b.sit.puesto)
  if (persiguiendo.length) return persiguiendo[0]
  return validas.sort((a, b) => a.sit.ventaja - b.sit.ventaja)[0]
}

/** Texto del aviso del domingo: "Vas 3º, te faltan 40 puntos para el 2º" */
export function textoDomingo({ liga, sit }) {
  const titulo = 'La semana cierra esta noche'
  if (sit.puesto === 1) {
    return {
      titulo,
      cuerpo: sit.ventaja === 0
        ? `Vas 1º en ${liga}, pero empatado con el 2º. Un entreno más y la semana es tuya.`
        : `Vas 1º en ${liga} con ${puntosTxt(sit.ventaja)} de ventaja sobre el 2º. No aflojes.`,
    }
  }
  const objetivo = sit.puesto - 1
  return {
    titulo,
    cuerpo: sit.faltan === 0
      ? `Vas ${sit.puesto}º en ${liga}, empatado con el ${objetivo}º. Un empujón y le pasas.`
      : `Vas ${sit.puesto}º en ${liga}, te faltan ${puntosTxt(sit.faltan)} para el ${objetivo}º.`,
  }
}

// =====================================================================
// CASTA · CLASIFICACIÓN DE GIMNASIOS (liga por provincia)
//
//   Puntuación del gimnasio (0-100) =
//     40 % Fuerza ........ fuerza relativa media (tipo DOTS) de su top 10
//     30 % Progreso ...... media del Pilar A (progreso) de sus usuarios activos
//     30 % Participación . % de sus usuarios registrados activos esa semana
//
//   "Activo" = ha entrenado al menos 1 día esa semana.
//   Con menos de 10 usuarios activos el gimnasio sale como "provisional".
//   Este archivo NO toca la base de datos. Lo usa el servidor ("ranking-gimnasios").
//   Tests: gimnasios.test.js
// =====================================================================

export const CONFIG_GIMNASIOS = {
  pesos: { fuerza: 0.4, progreso: 0.3, participacion: 0.3 },
  minimoActivos: 10,            // para entrar en la clasificación oficial
  tamanoTop: 10,
  fuerzaReferencia: 500,        // fuerza relativa 500 (nivel élite) = 100 puntos de fuerza
  progresoMaximo: 400,          // Pilar A va de 0 a 400 → se pasa a 0-100
  gimnasiosParaActivar: 5,      // una provincia se activa con 5 gimnasios
  videoObligatorioTop10: false, // Daniel decidió vídeos OPCIONALES (insignia "verificado"). Poner true para exigirlo.
}

const r2 = (n) => Math.round(n * 100) / 100
const media = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0)

/**
 * Calcula la puntuación de un gimnasio en una semana y sus tres top 10.
 * @param usuarios [{ user_id, alias, publico, activo, fuerzaRelativa, progreso, consistencia, sesiones, verificado }]
 *   publico = aparece en rankings con su alias (si es privado cuenta para la media pero no sale en los tops)
 */
export function puntuacionGimnasio(usuarios, config = CONFIG_GIMNASIOS) {
  const C = config
  const registrados = usuarios.length
  const activos = usuarios.filter((u) => u.activo)

  const porFuerza = activos.filter((u) => u.fuerzaRelativa > 0).sort((a, b) => b.fuerzaRelativa - a.fuerzaRelativa)
  const fuerzaMedia = media(porFuerza.slice(0, C.tamanoTop).map((u) => u.fuerzaRelativa))
  const fuerza = Math.min(100, (fuerzaMedia / C.fuerzaReferencia) * 100)
  const progreso = Math.min(100, (media(activos.map((u) => u.progreso)) / C.progresoMaximo) * 100)
  const participacion = registrados ? (activos.length / registrados) * 100 : 0
  const total = C.pesos.fuerza * fuerza + C.pesos.progreso * progreso + C.pesos.participacion * participacion

  const visibles = activos.filter((u) => u.publico)
  const top = (lista, valor, detalle) => lista.slice(0, C.tamanoTop).map((u, i) => ({
    puesto: i + 1, user_id: u.user_id, alias: u.alias, valor: r2(valor(u)), detalle: detalle(u), verificado: !!u.verificado,
  }))

  return {
    fuerza: r2(fuerza), progreso: r2(progreso), participacion: r2(participacion), total: r2(total),
    fuerza_media: r2(fuerzaMedia), registrados, usuarios_activos: activos.length,
    oficial: activos.length >= C.minimoActivos,
    tops: {
      fuerza: top(visibles.filter((u) => u.fuerzaRelativa > 0 && (!C.videoObligatorioTop10 || u.verificado))
        .sort((a, b) => b.fuerzaRelativa - a.fuerzaRelativa), (u) => u.fuerzaRelativa, () => 'fuerza relativa'),
      progreso: top(visibles.filter((u) => u.progreso > 0).sort((a, b) => b.progreso - a.progreso), (u) => u.progreso, () => 'pts de progreso'),
      constancia: top(visibles.filter((u) => u.consistencia > 0).sort((a, b) => b.consistencia - a.consistencia || b.sesiones - a.sesiones),
        (u) => u.consistencia, (u) => `${u.sesiones} días`),
    },
  }
}

/** Ordena la clasificación: primero los oficiales (≥10 activos) por puntos y después los provisionales. */
export function clasificar(gimnasios) {
  const orden = [...gimnasios].sort((a, b) => (b.oficial - a.oficial) || (b.total - a.total) || a.nombre.localeCompare(b.nombre))
  let puesto = 0
  return orden.map((g) => ({ ...g, posicion: g.oficial ? ++puesto : null }))
}

/** Estado de una provincia según los gimnasios apuntados. */
export function estadoProvincia(numGimnasios, config = CONFIG_GIMNASIOS) {
  return numGimnasios >= config.gimnasiosParaActivar
    ? { estado: 'activa', faltan: 0 }
    : { estado: 'en_desbloqueo', faltan: config.gimnasiosParaActivar - numGimnasios }
}

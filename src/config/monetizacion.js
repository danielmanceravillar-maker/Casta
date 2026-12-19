// Fase 9 · Monetización. Los interruptores de verdad están en la base de datos
// (tabla ajustes_app) y se cambian desde Perfil → Panel de administración, sin tocar código.
// Aquí solo va lo que no cambia a menudo.

// Qué incluye Premium. Ninguna de estas cosas da puntos ni ventaja en ligas o gimnasios.
export const VENTAJAS_PREMIUM = [
  { clave: 'estadisticas', titulo: 'Estadísticas avanzadas', texto: 'Ritmo de mejora por ejercicio, proyección a 3 meses y tu mejor semana.' },
  { clave: 'temas', titulo: 'Temas y personalización', texto: '5 acabados para la app: Oro, Esmeralda, Acero, Rubí y Platino.' },
  { clave: 'insignias', titulo: 'Insignias exclusivas', texto: 'Una insignia junto a tu alias en ligas y rankings.' },
  { clave: 'historial', titulo: 'Historial completo', texto: 'Todos tus entrenos, sin límite de tiempo.' },
  { clave: 'liga_grande', titulo: 'Ligas más grandes', texto: 'Amplía tus ligas a más miembros.' },
]

export const TEMAS = [
  { clave: 'oro', lema: 'Art déco y polvo de oro', nombre: 'Oro', color: '#D9B56A' },
  { clave: 'esmeralda', lema: 'Facetas y destellos', nombre: 'Esmeralda', color: '#3CCB8C' },
  { clave: 'acero', lema: 'Metal pulido', nombre: 'Acero', color: '#7EA6FF' },
  { clave: 'rubi', lema: 'Terciopelo que late', nombre: 'Rubí', color: '#F0647A' },
  { clave: 'platino', lema: 'Perla iridiscente y borde de nácar', nombre: 'Platino', color: '#D5D9E0' },
]

export const INSIGNIAS = [
  { clave: 'fundador', nombre: 'Fundador', emoji: '🏛️' },
  { clave: 'corona', nombre: 'Corona', emoji: '👑' },
  { clave: 'rayo', nombre: 'Rayo', emoji: '⚡' },
  { clave: 'diamante', nombre: 'Diamante', emoji: '💎' },
  { clave: 'llama', nombre: 'Llama', emoji: '🔥' },
]

// Red de anuncios externa (Google AdSense). Vacío = solo anuncios propios de CASTA, sin cookies.
// Rellenar cuando Google apruebe la cuenta: ca-pub-XXXXXXXXXXXXXXXX y el id del bloque.
export const ADSENSE = { cliente: '', bloque: '' }

// Lo que se ve si la base de datos aún no tiene los interruptores: todo apagado.
export const AJUSTES_POR_DEFECTO = {
  premium_activo: false, pagos_activos: false, anuncios_activos: false, anuncios_red: false, recompensados_activos: false,
  precio_mensual_cent: 499, precio_anual_cent: 3999, dias_prueba: 7, historial_gratis_dias: 90, miembros_liga_premium: 20,
  // Fase 10 (B2B)
  gimnasios_pro_activo: false, precio_gimnasio_cent: 2900, dias_prueba_gimnasio: 14, retos_activos: false,
  // Fase 11 (comida por foto con IA)
  foto_ia_activa: false, foto_ia_modelo: 'claude-opus-5-5', foto_ia_gratis_dia: 2, foto_ia_premium_dia: 8, foto_ia_presupuesto_mes_cent: 1000,
}

// Lo que incluye el plan Gimnasio Pro (cuota mensual del gimnasio). Nada de esto cambia su puntuación.
export const VENTAJAS_GIMNASIO_PRO = [
  ['Liga interna con tu marca', 'Una clasificación de constancia solo para tus socios, con tu color, tu logo y tu lema.'],
  ['Panel de estadísticas', 'Socios activos semana a semana, retención, socios en riesgo de abandono, horas punta y ejercicios más usados.'],
  ['Retos para tus socios', 'Retos patrocinados solo para tu gimnasio (los gestiona CASTA contigo).'],
]

export const euros = (cent) => (cent / 100).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })

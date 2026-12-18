// =====================================================================
// Recordatorios: decide qué aviso toca enviar a cada usuario.
// Lo usan la app (para explicar los horarios) y el servidor (para enviarlos).
// =====================================================================

export const VENTANA_HORAS = 3 // si el aviso no salió a su hora, se puede enviar hasta 3 h después

export const TEXTOS = {
  entreno: {
    titulo: 'Hora de entrenar 💪',
    cuerpo: 'Hoy toca. Cada entreno suma puntos de constancia en tus ligas.',
    url: '/entreno',
  },
  comida: {
    titulo: '¿Apuntas tus comidas?',
    cuerpo: 'Registrar lo que has comido hoy suma en el pilar de nutrición. Es un minuto.',
    url: '/progreso?tab=nutricion',
  },
  semana: {
    titulo: 'La semana cierra esta noche',
    cuerpo: 'Te quedan unas horas para sumar puntos. Mira cómo vas en tus ligas.',
    url: '/ligas',
  },
}

const DIAS = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }

// Fecha, día de la semana (1 lunes … 7 domingo) y minutos del día en la zona del usuario
export function horaLocal(ahora, zona = 'Europe/Madrid') {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit',
      weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(ahora).map((p) => [p.type, p.value]),
  )
  return {
    fecha: `${partes.year}-${partes.month}-${partes.day}`,
    dia: DIAS[partes.weekday],
    minutos: Number(partes.hour) * 60 + Number(partes.minute),
  }
}

const aMinutos = (hora = '00:00') => {
  const [h, m] = String(hora).split(':').map(Number)
  return h * 60 + (m || 0)
}

const enVentana = (minutos, hora) => {
  const desde = aMinutos(hora)
  return minutos >= desde && minutos < desde + VENTANA_HORAS * 60
}

// Devuelve los tipos de aviso que tocan ahora: ['entreno', 'comida', 'semana']
// "hecho" indica lo que el usuario ya ha hecho hoy (para no molestar): { entreno: true, comida: false }
export function avisosPendientes(rec, ahora = new Date(), hecho = {}) {
  const { fecha, dia, minutos } = horaLocal(ahora, rec.zona || 'Europe/Madrid')
  const enviado = rec.enviado || {}
  const tipos = []
  if (rec.entreno && (rec.entreno_dias || []).includes(dia) && enVentana(minutos, rec.entreno_hora)
      && enviado.entreno !== fecha && !hecho.entreno) tipos.push('entreno')
  if (rec.comida && enVentana(minutos, rec.comida_hora) && enviado.comida !== fecha && !hecho.comida) tipos.push('comida')
  if (rec.semana && dia === 7 && enVentana(minutos, rec.semana_hora) && enviado.semana !== fecha) tipos.push('semana')
  return { fecha, tipos }
}

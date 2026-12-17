// Traduce los errores más comunes de Supabase a un español claro
export function traducirError(mensaje = '') {
  const m = mensaje.toLowerCase()
  if (m.includes('invalid login credentials')) return 'Email o contraseña incorrectos.'
  if (m.includes('email not confirmed')) return 'Confirma tu email: te hemos enviado un enlace.'
  if (m.includes('user already registered')) return 'Ya existe una cuenta con ese email. Inicia sesión.'
  if (m.includes('password should be at least')) return 'La contraseña debe tener al menos 8 caracteres.'
  if (m.includes('rate limit')) return 'Demasiados intentos. Espera un minuto y vuelve a probar.'
  if (m.includes('unable to validate email')) return 'Ese email no parece válido.'
  return mensaje || 'Algo ha fallado. Inténtalo de nuevo.'
}

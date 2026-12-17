import { createClient } from '@supabase/supabase-js'

// Conexión con la base de datos. Los valores vienen de las variables de entorno
// (en Vercel: Settings > Environment Variables).
// Se limpian espacios y comillas por si se pegaron sin querer.
const limpiar = (v) => (v ?? '').trim().replace(/^["']|["']$/g, '').replace(/\/+$/, '')
// Si se pegó la dirección con /rest/v1 al final, se quita
// Valores públicos del proyecto (seguros en la web; la protección real es la seguridad por filas).
// Si existen variables en Vercel, tienen prioridad.
const URL_PUBLICA = 'https://nzocuxienhhuascaziel.supabase.co'
const CLAVE_PUBLICA = 'sb_publishable_ctQx7b5G8aVVL433slAQ5g_p04aj10P'

const url = limpiar(import.meta.env.VITE_SUPABASE_URL || URL_PUBLICA).replace(/\/rest\/v1$/i, '')
const key = limpiar(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || CLAVE_PUBLICA)

let cliente = null
let problema = null

if (!url || !key) {
  problema = 'Faltan VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY en Vercel.'
} else if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)) {
  problema = `VITE_SUPABASE_URL no tiene el formato correcto. Debe ser como https://abcd.supabase.co y ahora es: "${url}"`
} else {
  try {
    cliente = createClient(url, key)
  } catch (e) {
    problema = `No se pudo conectar con Supabase: ${e.message}`
  }
}

export const supabase = cliente
export const supabaseConfigurado = Boolean(cliente)
export const problemaConfiguracion = problema

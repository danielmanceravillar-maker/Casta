import { createClient } from '@supabase/supabase-js'

// Conexión con la base de datos. Los valores vienen de las variables de entorno
// (en Vercel: Settings > Environment Variables).
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const supabaseConfigurado = Boolean(url && key)
export const supabase = supabaseConfigurado ? createClient(url, key) : null

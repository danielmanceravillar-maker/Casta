// Cliente de Supabase con permisos de servidor (la clave la pone Supabase sola)
import { createClient } from 'npm:@supabase/supabase-js@2'

function claveServidor(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (legacy) return legacy
  try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default } catch { return '' }
}

export const clienteAdmin = () => createClient(Deno.env.get('SUPABASE_URL')!, claveServidor(), { auth: { persistSession: false } })

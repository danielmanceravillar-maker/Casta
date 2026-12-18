import { problemaConfiguracion } from '../lib/supabase.js'

// Aparece si las claves de Supabase faltan o están mal pegadas en Vercel
export default function SinConfiguracion() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-3 px-6">
      <p className="font-titulo text-3xl font-extrabold tracking-[0.3em] text-oro">CASTA</p>
      <p className="text-sm text-suave">Falta conectar bien la base de datos.</p>
      <p className="rounded-xl border border-baja/40 p-3 text-sm text-baja break-words">{problemaConfiguracion}</p>
      <p className="text-xs text-suave">
        Corrígelo en Vercel &gt; Settings &gt; Environment Variables y luego haz Redeploy.
      </p>
    </div>
  )
}

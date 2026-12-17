// Aparece si faltan las claves de Supabase en Vercel (o en .env.local)
export default function SinConfiguracion() {
  return (
    <div className="mx-auto flex min-h-full max-w-sm flex-col justify-center gap-3 px-6">
      <p className="font-titulo text-3xl font-extrabold tracking-[0.3em] text-oro">CASTA</p>
      <p className="text-sm text-suave">
        Falta conectar la base de datos. Añade <code className="text-texto">VITE_SUPABASE_URL</code> y{' '}
        <code className="text-texto">VITE_SUPABASE_PUBLISHABLE_KEY</code> en Vercel y vuelve a desplegar.
      </p>
    </div>
  )
}

# CASTA

App de gimnasio donde gana quien más mejora y quien es más constante. *Aquí cualquiera puede ganar a sus amigos.*

## Estructura
- `src/app/` — arranque de la app, rutas y diseño general
- `src/components/` — piezas reutilizables (botones, tarjetas, barra inferior)
- `src/config/features.js` — interruptores para activar o desactivar secciones y reglas ajustables
- `src/features/` — cada sección en su carpeta: `auth`, `progreso`, `ligas`, `gimnasios`, `legal`
- `src/lib/supabase.js` — conexión con la base de datos
- `supabase/migrations/` — SQL de la base de datos (pegar en Supabase > SQL Editor, en orden)

## Variables de entorno (Vercel)
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

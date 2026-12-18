import { useState } from 'react'
import { TrendingUp, Trophy, Building2, ShieldCheck } from 'lucide-react'

// Pantalla de bienvenida: se ve la primera vez que alguien abre CASTA sin cuenta
const DIAPOSITIVAS = [
  {
    Icono: TrendingUp, color: 'text-progreso', fondo: 'bg-progreso/10',
    titulo: 'Gana quien más mejora',
    texto: 'Aquí no gana el más fuerte. Gana quien más progresa y más constante es. Compites contra tu yo de ayer.',
  },
  {
    Icono: Trophy, color: 'text-ligas', fondo: 'bg-ligas/10',
    titulo: 'Ligas con tus amigos',
    texto: 'Crea una liga, invita a tu grupo y cada semana se reparte la gloria. Puntos por progreso, constancia y nutrición.',
  },
  {
    Icono: Building2, color: 'text-oro', fondo: 'bg-oro/10',
    titulo: 'Tu gimnasio contra los demás',
    texto: 'Únete a tu gimnasio y compite en la clasificación de tu provincia. Empezamos por Sevilla.',
  },
  {
    Icono: ShieldCheck, color: 'text-texto', fondo: 'bg-texto/10',
    titulo: 'Tus datos, solo tuyos',
    texto: 'Tu peso y tus medidas nunca se enseñan a nadie. Gratis, y pagar nunca da ventaja.',
  },
]

export default function Bienvenida({ alTerminar }) {
  const [i, setI] = useState(0)
  const d = DIAPOSITIVAS[i]
  const ultima = i === DIAPOSITIVAS.length - 1

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between">
        <span className="font-titulo text-xl font-extrabold tracking-[0.3em] text-oro">CASTA</span>
        {!ultima && <button onClick={() => alTerminar('registro')} className="text-sm text-suave">Saltar</button>}
      </div>

      <div key={i} className="deslizar flex flex-1 flex-col justify-center py-10">
        <span className={`grid h-24 w-24 place-items-center rounded-3xl ${d.fondo} ${d.color}`}><d.Icono size={44} strokeWidth={1.6} /></span>
        <h1 className="mt-8 font-titulo text-3xl font-bold leading-tight">{d.titulo}</h1>
        <p className="mt-3 text-base leading-relaxed text-suave">{d.texto}</p>
      </div>

      <div className="mb-6 flex justify-center gap-2" aria-hidden="true">
        {DIAPOSITIVAS.map((_, n) => (
          <span key={n} className={`h-1.5 rounded-full transition-all duration-300 ${n === i ? 'w-6 bg-oro' : 'w-1.5 bg-borde'}`} />
        ))}
      </div>

      {ultima ? (
        <div className="space-y-3">
          <button onClick={() => alTerminar('registro')} className="w-full rounded-xl bg-oro py-3.5 text-sm font-semibold text-fondo">Crear mi cuenta gratis</button>
          <button onClick={() => alTerminar('entrar')} className="w-full rounded-xl border border-borde py-3.5 text-sm font-semibold">Ya tengo cuenta</button>
        </div>
      ) : (
        <div className="space-y-3">
          <button onClick={() => setI(i + 1)} className="w-full rounded-xl bg-oro py-3.5 text-sm font-semibold text-fondo">Siguiente</button>
          <button onClick={() => alTerminar('entrar')} className="w-full py-2 text-sm text-suave">Ya tengo cuenta</button>
        </div>
      )}
    </div>
  )
}

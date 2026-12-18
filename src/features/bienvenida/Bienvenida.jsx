import { useState } from 'react'
import { TrendingUp, Trophy, Building2, ShieldCheck, ArrowRight } from 'lucide-react'
import Marca from '../../components/Marca.jsx'

// Pantalla de bienvenida: se ve la primera vez que alguien abre CASTA sin cuenta
const DIAPOSITIVAS = [
  {
    Icono: TrendingUp, color: '#2FD08C', antetitulo: 'La regla de CASTA',
    titulo: <>Gana quien más <span className="texto-oro">mejora</span></>,
    texto: 'Aquí no gana el más fuerte. Gana quien más progresa y más constante es. Compites contra tu yo de ayer.',
  },
  {
    Icono: Trophy, color: '#5B8CFF', antetitulo: 'Ligas',
    titulo: <>Reta a tu <span className="texto-oro">grupo</span></>,
    texto: 'Crea una liga, invita a tus amigos y cada semana se reparte la gloria. Puntos por progreso, constancia y nutrición.',
  },
  {
    Icono: Building2, color: '#D9B56A', antetitulo: 'Gimnasios',
    titulo: <>Tu gimnasio contra <span className="texto-oro">todos</span></>,
    texto: 'Únete a tu gimnasio y compite en la clasificación de tu provincia. Empezamos por Sevilla.',
  },
  {
    Icono: ShieldCheck, color: '#F4F1EA', antetitulo: 'Privacidad',
    titulo: <>Tus datos, <span className="texto-oro">solo tuyos</span></>,
    texto: 'Tu peso y tus medidas nunca se enseñan a nadie. Gratis, y pagar nunca da ventaja.',
  },
]

export default function Bienvenida({ alTerminar }) {
  const [i, setI] = useState(0)
  const d = DIAPOSITIVAS[i]
  const ultima = i === DIAPOSITIVAS.length - 1

  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-sm flex-col overflow-hidden px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))]">
      <div className="relative z-[1] flex items-center justify-between">
        <span className="flex items-center gap-2.5"><Marca tam={30} /><span className="texto-oro font-titulo text-lg font-extrabold tracking-[0.3em]">CASTA</span></span>
        {!ultima && <button onClick={() => alTerminar('registro')} className="pildora bg-white/5 px-3 py-1.5 text-xs text-suave">Saltar</button>}
      </div>

      <div key={i} className="deslizar flex flex-1 flex-col justify-center py-8">
        {/* Emblema: anillos concéntricos con halo del color de la diapositiva */}
        <div className="relative mx-auto mb-12 grid h-56 w-56 place-items-center">
          <span aria-hidden="true" className="absolute inset-0 rounded-full blur-3xl" style={{ background: `radial-gradient(circle, ${d.color}33, transparent 65%)` }} />
          <span aria-hidden="true" className="absolute inset-0 rounded-full border border-white/[.05]" />
          <span aria-hidden="true" className="absolute inset-6 rounded-full border border-white/[.07]" />
          <span aria-hidden="true" className="absolute inset-12 rounded-full border border-white/[.09]" />
          <span aria-hidden="true" className="absolute inset-0 animate-[spin_14s_linear_infinite]">
            <span className="absolute left-1/2 top-0 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: d.color, boxShadow: `0 0 14px ${d.color}` }} />
          </span>
          <span className="celebracion relative grid h-24 w-24 place-items-center rounded-[28px] border border-white/10 bg-gradient-to-b from-elevada to-tarjeta shadow-[0_20px_50px_-20px_rgba(0,0,0,.9),inset_0_1px_0_rgba(255,255,255,.08)]" style={{ color: d.color }}>
            <d.Icono size={42} strokeWidth={1.6} />
          </span>
        </div>
        <p className="eyebrow mb-3 text-oro/80">{d.antetitulo}</p>
        <h1 className="font-titulo text-[40px] font-bold leading-[1.02]">{d.titulo}</h1>
        <p className="mt-4 text-[15px] leading-relaxed text-suave">{d.texto}</p>
      </div>

      <div className="mb-6 flex gap-1.5" aria-hidden="true">
        {DIAPOSITIVAS.map((_, n) => (
          <span key={n} className={`h-1 flex-1 rounded-full transition-all duration-500 ${n <= i ? 'bg-oro' : 'bg-white/10'}`} />
        ))}
      </div>

      {ultima ? (
        <div className="space-y-3">
          <button onClick={() => alTerminar('registro')} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-oro text-[15px] font-bold text-fondo active:scale-[.98] transition">Crear mi cuenta gratis <ArrowRight size={18} /></button>
          <button onClick={() => alTerminar('entrar')} className="h-12 w-full rounded-2xl border border-borde text-sm font-semibold">Ya tengo cuenta</button>
        </div>
      ) : (
        <div className="space-y-3">
          <button onClick={() => setI(i + 1)} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-oro text-[15px] font-bold text-fondo active:scale-[.98] transition">Siguiente <ArrowRight size={18} /></button>
          <button onClick={() => alTerminar('entrar')} className="h-10 w-full text-sm text-suave">Ya tengo cuenta</button>
        </div>
      )}
    </div>
  )
}

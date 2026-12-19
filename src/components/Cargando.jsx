import Marca from './Marca.jsx'

// Pantalla de carga: el símbolo de CASTA respirando (en vez de una pantalla vacía)
export default function Cargando() {
  return (
    <div className="flex min-h-dvh w-full flex-col items-center justify-center gap-5">
      <Marca tam={56} className="animate-pulse drop-shadow-[0_10px_30px_rgba(var(--oro-rgb),.25)]" />
      <p className="font-titulo text-sm font-bold tracking-[0.5em] text-oro/80">CASTA</p>
    </div>
  )
}

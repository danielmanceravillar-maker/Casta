// Botón de CASTA.
// variante: "oro" (acción principal, metálico) · "borde" (secundaria) · "fantasma" (terciaria) · "peligro"
// tam: "md" (48 px, por defecto) · "lg" (56 px, acciones grandes de entreno) · "sm" (40 px)
export default function Boton({ variante = 'oro', tam = 'md', className = '', ...props }) {
  const estilos = {
    oro: 'bg-oro text-fondo font-semibold shadow-[0_10px_30px_-12px_rgba(var(--oro-rgb),.6)] hover:brightness-105',
    borde: 'card text-texto font-semibold hover:border-linea',
    fantasma: 'text-suave font-medium hover:text-texto',
    peligro: 'border border-baja/40 bg-baja/10 text-baja font-semibold',
  }
  const tamanos = { sm: 'h-10 px-4 text-[13px] rounded-xl', md: 'h-12 px-5 text-sm rounded-xl', lg: 'h-14 px-6 text-[15px] rounded-2xl' }
  return (
    <button
      className={`flex w-full items-center justify-center gap-2 tracking-[-0.01em] disabled:pointer-events-none disabled:opacity-40 ${tamanos[tam]} ${estilos[variante]} ${className}`}
      {...props}
    />
  )
}

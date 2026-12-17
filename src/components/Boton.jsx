// Botón con los estilos de CASTA. variante: "oro" (principal) o "borde" (secundario)
export default function Boton({ variante = 'oro', className = '', ...props }) {
  const estilos = {
    oro: 'bg-oro text-fondo hover:brightness-110',
    borde: 'border border-borde bg-tarjeta text-texto hover:border-suave',
  }
  return (
    <button
      className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition disabled:opacity-50 ${estilos[variante]} ${className}`}
      {...props}
    />
  )
}

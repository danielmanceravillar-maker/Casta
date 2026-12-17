// Tarjeta base reutilizable con el estilo de CASTA
export default function Tarjeta({ children, className = '' }) {
  return (
    <section className={`animar-entrada rounded-2xl border border-borde bg-tarjeta p-5 ${className}`}>
      {children}
    </section>
  )
}

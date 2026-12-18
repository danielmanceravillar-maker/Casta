// Tarjeta base reutilizable con el acabado de CASTA. destacada = versión dorada.
export default function Tarjeta({ children, className = '', destacada = false }) {
  return (
    <section className={`animar-entrada ${destacada ? 'card-oro' : 'card'} p-5 ${className}`}>
      {children}
    </section>
  )
}

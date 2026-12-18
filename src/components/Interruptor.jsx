// Interruptor de encendido / apagado
export default function Interruptor({ activo, onCambio, etiqueta, disabled = false }) {
  return (
    <button type="button" role="switch" aria-checked={activo} aria-label={etiqueta} disabled={disabled} onClick={() => onCambio(!activo)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${activo ? 'bg-oro' : 'bg-borde'}`}>
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-texto shadow transition-all ${activo ? 'left-6' : 'left-1'}`} />
    </button>
  )
}

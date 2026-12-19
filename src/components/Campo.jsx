// Campo de texto con etiqueta
export default function Campo({ etiqueta, ayuda, className = '', ...props }) {
  return (
    <label className={`block ${className}`}>
      {etiqueta && <span className="mb-1.5 block text-[12px] font-medium text-suave">{etiqueta}</span>}
      <input
        className="h-12 w-full min-w-0 rounded-xl border border-borde bg-capa px-4 text-base text-texto shadow-[inset_0_1px_2px_rgba(0,0,0,.4)] outline-none transition placeholder:text-tenue focus:border-oro/70 focus:shadow-[0_0_0_4px_rgba(var(--oro-rgb),.12)]"
        {...props}
      />
      {ayuda && <span className="mt-1.5 block text-[12px] text-tenue">{ayuda}</span>}
    </label>
  )
}

// Campo de texto con etiqueta
export default function Campo({ etiqueta, ...props }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-suave">{etiqueta}</span>
      <input
        className="w-full rounded-xl border border-borde bg-fondo px-4 py-3 text-sm text-texto outline-none transition placeholder:text-suave/60 focus:border-oro"
        {...props}
      />
    </label>
  )
}

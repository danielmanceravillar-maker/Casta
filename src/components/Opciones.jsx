// Botones para elegir una opción (en vez de un desplegable)
export default function Opciones({ etiqueta, opciones, valor, onCambio, columnas = 2 }) {
  return (
    <div>
      {etiqueta && <span className="mb-2 block text-xs font-medium text-suave">{etiqueta}</span>}
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))` }}>
        {opciones.map((o) => {
          const activa = o.valor === valor
          return (
            <button key={String(o.valor)} type="button" onClick={() => onCambio(o.valor)}
              className={`rounded-xl border px-3 py-3 text-left text-sm transition ${
                activa ? 'border-oro bg-oro/10 text-texto' : 'border-borde bg-tarjeta text-suave hover:border-suave'}`}>
              <span className="block font-semibold">{o.texto}</span>
              {o.detalle && <span className="mt-0.5 block text-xs text-suave">{o.detalle}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}

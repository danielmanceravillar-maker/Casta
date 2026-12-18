// Cabecera grande de cada pantalla: antetítulo pequeño + título con fuerza
export default function TituloSeccion({ titulo, subtitulo, antetitulo, accion }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-3 animar-entrada">
      <div className="min-w-0">
        {antetitulo && <p className="eyebrow mb-1.5 text-oro/80">{antetitulo}</p>}
        <h1 className="font-titulo text-[34px] font-bold leading-[1.05]">{titulo}</h1>
        {subtitulo && <p className="mt-2 text-sm text-suave">{subtitulo}</p>}
      </div>
      {accion}
    </div>
  )
}

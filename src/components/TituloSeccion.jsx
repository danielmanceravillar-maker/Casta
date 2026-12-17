export default function TituloSeccion({ titulo, subtitulo }) {
  return (
    <div className="mb-5 animar-entrada">
      <h1 className="font-titulo text-3xl font-bold">{titulo}</h1>
      {subtitulo && <p className="mt-1 text-sm text-suave">{subtitulo}</p>}
    </div>
  )
}

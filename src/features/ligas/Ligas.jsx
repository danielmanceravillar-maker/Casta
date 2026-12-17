import Tarjeta from '../../components/Tarjeta.jsx'
import TituloSeccion from '../../components/TituloSeccion.jsx'

export default function Ligas() {
  return (
    <>
      <TituloSeccion titulo="Ligas" subtitulo="Aquí cualquiera puede ganar a sus amigos." />
      <Tarjeta>
        <p className="font-titulo text-lg font-semibold text-ligas">Próximamente</p>
        <p className="mt-2 text-sm text-suave">Ligas privadas de 2 a 12 amigos, temporadas de 4 semanas. Llegan en la Fase 5.</p>
      </Tarjeta>
    </>
  )
}

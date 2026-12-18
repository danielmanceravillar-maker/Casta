import Tarjeta from '../../components/Tarjeta.jsx'
import TituloSeccion from '../../components/TituloSeccion.jsx'
import EstadoConexion from '../../components/EstadoConexion.jsx'
import PuntoPartida from './PuntoPartida.jsx'
import ResumenEntrenos from './ResumenEntrenos.jsx'

export default function MiProgreso() {
  return (
    <>
      <TituloSeccion titulo="Mi progreso" subtitulo="Compite contra tu yo de ayer." />
      <Tarjeta>
        <p className="text-xs uppercase tracking-widest text-suave">Puntos esta semana</p>
        <p className="mt-2 font-titulo text-5xl font-bold text-oro">0<span className="text-xl text-suave"> / 1000</span></p>
        <p className="mt-3 text-sm text-suave">Tu panel llegará en la Fase 4.</p>
      </Tarjeta>
      <ResumenEntrenos />
      <PuntoPartida />
      <div className="mt-6"><EstadoConexion /></div>
    </>
  )
}

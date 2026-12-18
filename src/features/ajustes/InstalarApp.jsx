import { Download, Share, SquarePlus, CheckCircle2, MoreVertical } from 'lucide-react'
import { useInstalar } from '../../lib/instalar.js'
import Boton from '../../components/Boton.jsx'

// Explica cómo poner CASTA en la pantalla de inicio del móvil, como una app normal
export default function InstalarApp({ compacto = false }) {
  const { instalada, ios, puedeDirecto, instalar } = useInstalar()

  if (instalada) {
    return (
      <p className="flex items-center gap-2 text-sm text-progreso">
        <CheckCircle2 size={18} /> CASTA ya está instalada en este dispositivo.
      </p>
    )
  }

  if (puedeDirecto) {
    return (
      <div className="space-y-3">
        {!compacto && <p className="text-sm text-suave">Ponla en tu pantalla de inicio: se abre a pantalla completa y más rápido.</p>}
        <Boton onClick={instalar}><Download size={18} /> Instalar CASTA</Boton>
      </div>
    )
  }

  if (ios) {
    return (
      <ol className="space-y-3 text-sm text-suave">
        <Paso n={1}>Abre CASTA en <b className="text-texto">Safari</b>.</Paso>
        <Paso n={2}>Toca el botón <b className="text-texto">Compartir</b> <Share size={15} className="inline text-ligas" /> (abajo en el centro).</Paso>
        <Paso n={3}>Elige <b className="text-texto">Añadir a pantalla de inicio</b> <SquarePlus size={15} className="inline" /> y luego <b className="text-texto">Añadir</b>.</Paso>
        <Paso n={4}>Abre CASTA desde el nuevo icono. Así también podrás recibir avisos.</Paso>
      </ol>
    )
  }

  return (
    <ol className="space-y-3 text-sm text-suave">
      <Paso n={1}>Abre CASTA en <b className="text-texto">Chrome</b>.</Paso>
      <Paso n={2}>Toca el menú <MoreVertical size={15} className="inline" /> (arriba a la derecha).</Paso>
      <Paso n={3}>Elige <b className="text-texto">Instalar aplicación</b> o <b className="text-texto">Añadir a pantalla de inicio</b>.</Paso>
    </ol>
  )
}

function Paso({ n, children }) {
  return (
    <li className="flex gap-3">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-oro/15 text-xs font-semibold text-oro">{n}</span>
      <span className="pt-0.5">{children}</span>
    </li>
  )
}

import Boton from '../../components/Boton.jsx'

// Botones de "Atrás" y "Continuar" y mensaje de error
export default function Pie({ atras, puedeSeguir = true, enviando, texto = 'Continuar', error }) {
  return (
    <div className="mt-8 space-y-3">
      {error && <p className="rounded-2xl border border-baja/40 bg-baja/5 p-3 text-sm text-baja">{error}</p>}
      <div className="flex gap-3">
        {atras && <Boton type="button" variante="borde" className="w-1/3" onClick={atras}>Atrás</Boton>}
        <Boton type="submit" disabled={!puedeSeguir || enviando}>{enviando ? 'Guardando…' : texto}</Boton>
      </div>
    </div>
  )
}

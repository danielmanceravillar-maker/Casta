import { Component } from 'react'

// Si algo falla, en vez de una pantalla negra mostramos qué ha pasado
export default class ErrorPantalla extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-3 px-6">
        <p className="font-titulo text-3xl font-extrabold tracking-[0.3em] text-oro">CASTA</p>
        <p className="text-sm text-suave">Algo ha fallado. Haz una captura de este mensaje:</p>
        <p className="rounded-xl border border-baja/40 p-3 font-mono text-xs text-baja break-words">
          {String(this.state.error?.message || this.state.error)}
        </p>
        <button className="rounded-xl bg-oro px-4 py-3 text-sm font-semibold text-fondo" onClick={() => location.reload()}>
          Recargar
        </button>
      </div>
    )
  }
}

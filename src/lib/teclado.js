// Teclado del móvil: que lo que estás escribiendo nunca quede tapado.
// - Publica el hueco visible real (por encima del teclado) en variables CSS:
//   --vv-top, --vv-alto y --teclado. Las hojas que suben desde abajo las usan
//   para apoyarse justo encima del teclado en vez de quedar debajo.
// - Marca <html class="teclado-abierto"> mientras el teclado está fuera
//   (se oculta la barra inferior para dejar más sitio).
// - Al tocar un campo, lo desplaza al centro de la parte visible si el teclado lo tapa.

const CAMPOS = 'input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]):not([type=file]), textarea, select, [contenteditable="true"]'

export function hueco(vv, altoVentana) {
  const alto = vv ? vv.height : altoVentana
  const top = vv ? vv.offsetTop : 0
  const teclado = Math.max(0, Math.round(altoVentana - alto - top))
  return { top: Math.round(top), alto: Math.round(alto), teclado, abierto: teclado > 120 }
}

// ¿Hay que mover el campo? Sí si su parte de abajo queda bajo el teclado o su parte de arriba bajo la cabecera.
export function tapado(rect, visible, margen = 16, cabecera = 64) {
  return rect.bottom > visible.top + visible.alto - margen || rect.top < visible.top + cabecera
}

export function instalarTeclado() {
  if (typeof window === 'undefined' || window.__tecladoListo) return
  window.__tecladoListo = true
  const vv = window.visualViewport
  const raiz = document.documentElement
  let enfocado = null

  const centrar = () => {
    if (!enfocado || !document.contains(enfocado)) return
    const v = hueco(vv, window.innerHeight)
    if (tapado(enfocado.getBoundingClientRect(), v)) {
      enfocado.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
  }

  const actualizar = () => {
    const v = hueco(vv, window.innerHeight)
    raiz.style.setProperty('--vv-top', `${v.top}px`)
    raiz.style.setProperty('--vv-alto', `${v.alto}px`)
    raiz.style.setProperty('--teclado', `${v.teclado}px`)
    raiz.classList.toggle('teclado-abierto', v.abierto && !!enfocado)
  }

  let espera = null
  const programar = (ms) => { clearTimeout(espera); espera = setTimeout(centrar, ms) }

  if (vv) {
    vv.addEventListener('resize', () => { actualizar(); if (enfocado) programar(60) })
    vv.addEventListener('scroll', actualizar)
  }
  window.addEventListener('resize', actualizar)

  document.addEventListener('focusin', (e) => {
    const el = e.target
    if (!(el instanceof Element) || !el.matches(CAMPOS)) return
    enfocado = el
    actualizar()
    // El teclado tarda en subir (≈250-350 ms en iPhone): miramos dos veces.
    programar(320)
    setTimeout(centrar, 650)
  })
  document.addEventListener('focusout', () => {
    enfocado = null
    // Si se pasa a otro campo, focusin vuelve a fijarlo enseguida.
    setTimeout(actualizar, 80)
  })

  actualizar()
}

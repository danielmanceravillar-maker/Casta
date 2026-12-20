import { describe, it, expect } from 'vitest'
import { hueco, tapado } from './teclado.js'

describe('teclado', () => {
  it('sin teclado no hay hueco', () => {
    expect(hueco({ height: 800, offsetTop: 0 }, 800)).toMatchObject({ teclado: 0, abierto: false })
  })
  it('detecta el teclado de iPhone (la vista visible encoge)', () => {
    const v = hueco({ height: 460, offsetTop: 0 }, 844)
    expect(v.teclado).toBe(384)
    expect(v.abierto).toBe(true)
  })
  it('tiene en cuenta que la página se haya desplazado', () => {
    expect(hueco({ height: 460, offsetTop: 100 }, 844).teclado).toBe(284)
  })
  it('sin visualViewport usa la ventana', () => {
    expect(hueco(undefined, 700)).toMatchObject({ alto: 700, teclado: 0 })
  })
  it('un campo bajo el teclado está tapado; uno en medio no', () => {
    const visible = { top: 0, alto: 460 }
    expect(tapado({ top: 600, bottom: 648 }, visible)).toBe(true)
    expect(tapado({ top: 200, bottom: 248 }, visible)).toBe(false)
    expect(tapado({ top: 10, bottom: 58 }, visible)).toBe(true)
  })
})

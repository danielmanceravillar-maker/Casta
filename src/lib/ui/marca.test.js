import { describe, it, expect } from 'vitest'
import { colorMarcaLegible, contraste, estiloMarca, esHexValido } from './marca.js'

describe('color de marca del gimnasio', () => {
  it('deja igual un color que ya se ve bien', () => {
    expect(colorMarcaLegible('#FF6A00')).toBe('#FF6A00')
  })
  it('aclara un color demasiado oscuro hasta contraste 3', () => {
    const c = colorMarcaLegible('#101060')
    expect(c).not.toBe('#101060')
    expect(contraste(c, '#141417')).toBeGreaterThanOrEqual(3)
  })
  it('negro puro acaba siendo legible', () => {
    expect(contraste(colorMarcaLegible('#000000'), '#141417')).toBeGreaterThanOrEqual(3)
  })
  it('rechaza valores no válidos', () => {
    expect(esHexValido('rojo')).toBe(false)
    expect(colorMarcaLegible('#12')).toBeNull()
    expect(estiloMarca(null)).toBeUndefined()
  })
  it('da las tres variables del tema', () => {
    expect(Object.keys(estiloMarca('#2FD08C'))).toEqual(['--color-oro', '--color-oro-claro', '--color-oro-hondo'])
  })
})

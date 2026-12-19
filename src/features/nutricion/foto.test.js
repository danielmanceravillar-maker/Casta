import { describe, it, expect } from 'vitest'
import { escalarAlimento, aEntrada, totalDe } from './foto.js'

const arroz = { nombre: 'Arroz', cantidad_g: 150, kcal: 195, proteinas_g: 4, carbohidratos_g: 42, grasas_g: 0.4 }

describe('comida por foto', () => {
  it('escala los macros al cambiar los gramos (y vuelve al original sin errores)', () => {
    const doble = escalarAlimento(arroz, 300)
    expect(doble.kcal).toBe(390)
    expect(doble.carbohidratos_g).toBe(84)
    expect(escalarAlimento(doble, 150).kcal).toBe(195)
    expect(escalarAlimento(arroz, 0).kcal).toBe(0)
  })
  it('respeta los límites de la base de datos', () => {
    const e = aEntrada({ nombre: 'Tarta', cantidad_g: 0.4, kcal: 9999.6, proteinas_g: 500, carbohidratos_g: -3, grasas_g: 12.5 }, 'cena')
    expect(e).toMatchObject({ momento: 'cena', cantidad_g: null, kcal: 4000, proteinas_g: 300, carbohidratos_g: 0, grasas_g: 12.5, alimento_id: null })
    expect(e.descripcion).toContain('Tarta')
  })
  it('suma el total', () => {
    expect(totalDe([arroz, arroz]).kcal).toBe(390)
  })
})

import { corregirAlimento, alimentoManual } from './foto.js'
describe('corregir resultado de la foto', () => {
  it('lo corregido se convierte en la nueva base para escalar', () => {
    const a = escalarAlimento({ nombre: 'Arroz', cantidad_g: 200, kcal: 260, proteinas_g: 5, carbohidratos_g: 56, grasas_g: 1 }, 100)
    const c = corregirAlimento(a, { kcal: 150, nombre: 'Arroz integral' })
    expect(c.nombre).toBe('Arroz integral')
    expect(c.kcal).toBe(150)
    expect(escalarAlimento(c, 200).kcal).toBe(300)
  })
  it('no admite negativos', () => {
    expect(corregirAlimento(alimentoManual(), { kcal: -5 }).kcal).toBe(0)
  })
})

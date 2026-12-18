import { describe, it, expect } from 'vitest'
import { macrosDe, sumar, estadoDia, normalizar, repartoMacros } from './comida.js'

const pollo = { kcal: 110, proteinas: 23, carbohidratos: 0, grasas: 1.5 }

describe('Comidas', () => {
  it('calcula una cantidad a partir de los valores por 100 g', () => {
    expect(macrosDe(pollo, 150)).toEqual({ kcal: 165, proteinas_g: 34.5, carbohidratos_g: 0, grasas_g: 2.3 })
  })
  it('suma el día', () => {
    const t = sumar([{ kcal: 165, proteinas_g: 34.5 }, { kcal: 300, proteinas_g: 10, carbohidratos_g: 50, grasas_g: 5 }])
    expect(t).toEqual({ kcal: 465, proteinas_g: 44.5, carbohidratos_g: 50, grasas_g: 5 })
  })
  it('detecta un día por debajo del mínimo seguro', () => {
    const e = estadoDia({ kcal: 1100, proteinas_g: 90 }, { objetivoKcal: 1800, objetivoProteina: 100, sexo: 'mujer' })
    expect(e.kcal).toBe('bajo_minimo')
    expect(e.minimo).toBe(1200)
  })
  it('±10 % del objetivo cuenta como en objetivo', () => {
    const o = { objetivoKcal: 2500, objetivoProteina: 150, sexo: 'hombre' }
    expect(estadoDia({ kcal: 2300, proteinas_g: 150 }, o)).toMatchObject({ kcal: 'en_objetivo', proteinaOk: true })
    expect(estadoDia({ kcal: 2000, proteinas_g: 100 }, o)).toMatchObject({ kcal: 'por_debajo', proteinaOk: false, restantes: 500 })
    expect(estadoDia({ kcal: 2900, proteinas_g: 100 }, o).kcal).toBe('por_encima')
  })
  it('busca sin tildes', () => expect(normalizar('  Plátano ')).toBe('platano'))
  it('reparte carbohidratos y grasas sin pasarse del objetivo', () => {
    const m = repartoMacros(2500, 150)
    expect(m.proteinas_g * 4 + m.carbohidratos_g * 4 + m.grasas_g * 9).toBeGreaterThan(2450)
    expect(m.proteinas_g * 4 + m.carbohidratos_g * 4 + m.grasas_g * 9).toBeLessThan(2550)
  })
})

import { describe, it, expect } from 'vitest'
import { epley, factorDots, fuerzaRelativa, validarSerie, rmDeSerie, EJERCICIOS_TEST } from './fuerza.js'
import { objetivoDiario, calcularEdad, KCAL_MIN } from './nutricion.js'

const ej = (clave) => EJERCICIOS_TEST.find((e) => e.clave === clave)

describe('Epley', () => {
  it('100 kg x 5 = 116,5 kg', () => expect(epley(100, 5)).toBe(116.5))
  it('devuelve 0 con datos vacíos', () => expect(epley(0, 5)).toBe(0))
  it('dominadas suman peso corporal + lastre', () =>
    expect(rmDeSerie(ej('dominadas'), { carga: 10, repeticiones: 6 }, 70)).toBe(96))
})

describe('DOTS', () => {
  it('hombre 90 kg con total 500 kg ≈ 323,3 (valor de referencia DOTS)', () => {
    expect(500 * factorDots(90, 'hombre')).toBeCloseTo(323.3, 1)
  })
  it('a igual total, la persona más ligera puntúa más', () => {
    expect(factorDots(60, 'hombre')).toBeGreaterThan(factorDots(100, 'hombre'))
  })
  it('a igual peso y total, la mujer puntúa más', () => {
    expect(factorDots(60, 'mujer')).toBeGreaterThan(factorDots(60, 'hombre'))
  })
  it('fuerza relativa con los tres básicos', () => {
    const fr = fuerzaRelativa({ sentadilla: 180, banca: 120, muerto: 200 }, 90, 'hombre')
    expect(fr).toBeGreaterThan(300)
    expect(fr).toBeLessThan(360)
  })
  it('sin ejercicios, 0', () => expect(fuerzaRelativa({}, 80, 'hombre')).toBe(0))
})

describe('Validación del test', () => {
  it('rechaza menos de 3 repeticiones', () =>
    expect(validarSerie(ej('banca'), { carga: 80, repeticiones: 2 }, 80, 'hombre')).toMatch(/entre 3 y 10/))
  it('rechaza un dato imposible', () =>
    expect(validarSerie(ej('banca'), { carga: 300, repeticiones: 5 }, 70, 'hombre')).toMatch(/demasiado alto/))
  it('acepta una serie normal', () =>
    expect(validarSerie(ej('banca'), { carga: 80, repeticiones: 5 }, 80, 'hombre')).toBeNull())
  it('dominadas sin lastre son válidas', () =>
    expect(validarSerie(ej('dominadas'), { carga: 0, repeticiones: 6 }, 75, 'hombre')).toBeNull())
})

describe('Objetivo diario', () => {
  const base = { sexo: 'mujer', pesoKg: 50, alturaCm: 155, edad: 30, diasEntreno: 1 }
  it('nunca baja del mínimo seguro', () => {
    const o = objetivoDiario({ ...base, objetivo: 'perder_grasa' })
    expect(o.kcal).toBeGreaterThanOrEqual(KCAL_MIN.mujer)
    expect(o.kcal).toBeGreaterThanOrEqual(o.kcalMin)
  })
  it('menores de 18 no tienen déficit', () => {
    const menor = { ...base, edad: 15, diasEntreno: 4 }
    const perder = objetivoDiario({ ...menor, objetivo: 'perder_grasa' })
    const mantener = objetivoDiario({ ...menor, objetivo: 'mantenimiento' })
    expect(perder.kcal).toBe(mantener.kcal)
    expect(perder.aviso).toBeTruthy()
  })
  it('ganar músculo da más calorías que mantenimiento', () => {
    const d = { sexo: 'hombre', pesoKg: 80, alturaCm: 180, edad: 25, diasEntreno: 4 }
    expect(objetivoDiario({ ...d, objetivo: 'ganar_musculo' }).kcal)
      .toBeGreaterThan(objetivoDiario({ ...d, objetivo: 'mantenimiento' }).kcal)
  })
  it('proteína 1,8 g/kg al ganar músculo', () =>
    expect(objetivoDiario({ sexo: 'hombre', pesoKg: 80, alturaCm: 180, edad: 25, diasEntreno: 4, objetivo: 'ganar_musculo' }).proteina).toBe(144))
  it('calcula la edad', () => expect(calcularEdad('2000-06-15', new Date('2026-06-14'))).toBe(25))
})

import { kcalEstimadas, volumen, pasoPeso, valoresIniciales } from './entreno.js'
describe('Entreno', () => {
  it('kcal estimadas: 60 min, 80 kg = 400', () => expect(kcalEstimadas(60, 80)).toBe(400))
  it('volumen suma peso corporal', () =>
    expect(volumen([{ peso_kg: 100, repeticiones: 5 }, { peso_kg: 10, peso_corporal_kg: 70, repeticiones: 6 }])).toBe(980))
  it('paso de peso', () => { expect(pasoPeso('barra')).toBe(2.5); expect(pasoPeso('mancuerna')).toBe(1) })
  it('repite la última serie', () => expect(valoresIniciales({ tipo: 'barra' }, { peso_kg: '60', repeticiones: 8 })).toEqual({ peso: 60, reps: 8 }))
})

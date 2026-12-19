import { describe, it, expect } from 'vitest'
import { resumenSemana, rangoSemana } from './resumen.js'

describe('tarjeta semanal', () => {
  it('rango de fechas', () => {
    expect(rangoSemana('2026-12-14')).toBe('14–20 dic')
    expect(rangoSemana('2026-12-28')).toBe('28 dic – 3 ene')
  })
  it('elige la liga donde mejor quedas y nunca incluye el peso', () => {
    const r = resumenSemana({
      alias: 'dani', semana: '2026-12-14', userId: 'yo',
      fila: { total: 640, desglose: { consistencia: { sesiones: 4, objetivo: 4, racha: 2 }, bonus: { records: 3, reto: { texto: 'Entrena 3 días', cumplido: true } } } },
      ligas: [
        { nombre: 'Curro', filas: [{ user_id: 'x', puesto: 1 }, { user_id: 'yo', puesto: 2 }, { user_id: 'z', puesto: 3 }] },
        { nombre: 'Barrio', filas: [{ user_id: 'yo', puesto: 1 }, { user_id: 'x', puesto: 2 }] },
        { nombre: 'Solo', filas: [{ user_id: 'yo', puesto: 1 }] },
      ],
    })
    expect(r).toMatchObject({ alias: 'dani', total: 640, puesto: 1, de: 2, liga: 'Barrio', records: 3, racha: 3, entrenos: 4 })
    expect(r.reto.cumplido).toBe(true)
    expect(JSON.stringify(r)).not.toMatch(/peso|kg/)
  })
  it('sin ligas ni puntos', () => {
    expect(resumenSemana({ alias: '', semana: '2026-12-14', userId: 'yo' })).toMatchObject({ alias: 'atleta', total: 0, puesto: null, racha: 0 })
  })
})

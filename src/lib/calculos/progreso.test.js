import { describe, it, expect } from 'vitest'
import * as P from './progreso.js'

describe('Fechas', () => {
  it('lunes de un jueves', () => expect(P.lunesDe('2026-12-17')).toBe('2026-12-14'))
  it('lunes de un domingo', () => expect(P.lunesDe('2026-12-20')).toBe('2026-12-14'))
})

describe('Rachas', () => {
  const hoy = '2026-12-17' // jueves
  it('cuenta semanas seguidas cumpliendo el objetivo', () => {
    const f = ['2026-11-30', '2026-12-02', '2026-12-07', '2026-12-09', '2026-12-14', '2026-12-16']
    expect(P.rachas(f, 2, hoy)).toEqual({ actual: 3, mejor: 3, estaSemana: 2 })
  })
  it('la semana en curso sin cumplir no rompe la racha', () => {
    const f = ['2026-12-07', '2026-12-09', '2026-12-14']
    expect(P.rachas(f, 2, hoy).actual).toBe(1)
  })
  it('un hueco rompe la racha', () => {
    const f = ['2026-11-23', '2026-11-25', '2026-12-07', '2026-12-09']
    const r = P.rachas(f, 2, hoy)
    expect(r.actual).toBe(1); expect(r.mejor).toBe(1)
  })
})

describe('Nivel', () => {
  it('nivel 1 con 0 XP', () => expect(P.nivelDeXp(0).nivel).toBe(1))
  it('nivel 2 con 300 XP', () => expect(P.nivelDeXp(300).nivel).toBe(2))
  it('progreso dentro del nivel', () => expect(P.nivelDeXp(600).progreso).toBeCloseTo(0.5))
  it('XP por actividad', () => expect(P.calcularXp({ entrenos: 2, records: 1 })).toBe(250))
})

describe('Músculos y volumen', () => {
  const s = [
    { fecha: '2026-12-15', grupo: 'pecho', secundarios: ['hombros', 'triceps'], peso_kg: 60, repeticiones: 8 },
    { fecha: '2026-12-15', grupo: 'espalda', secundarios: ['biceps'], peso_kg: 10, peso_corporal_kg: 70, repeticiones: 5 },
  ]
  it('series por grupo con secundarios a 0,5', () => {
    const r = P.seriesPorGrupo(s, '2026-12-14', '2026-12-20')
    expect(r.pecho).toBe(1); expect(r.brazos).toBe(1); expect(r.hombros).toBe(0.5)
  })
  it('volumen semanal', () => {
    const v = P.volumenSemanal(s, 2, '2026-12-17')
    expect(v[1]).toEqual({ semana: '2026-12-14', volumen: 880 }); expect(v[0].volumen).toBe(0)
  })
})

describe('Fuerza', () => {
  it('evolución con el test como punto inicial y mejor del día', () => {
    const e = P.evolucionRM([{ ejercicio_id: 2, fecha: '2026-12-10', rm: 80 }, { ejercicio_id: 2, fecha: '2026-12-10', rm: 85 }],
      [{ ejercicio_id: 2, fecha: '2026-12-01', rm: 76 }], 2)
    expect(e).toEqual([{ fecha: '2026-12-01', valor: 76 }, { fecha: '2026-12-10', valor: 85 }])
    expect(P.mejoraPorcentaje(e)).toBe(11.8)
  })
  it('kcal por pasos', () => expect(P.kcalPorPasos(10000, 80)).toBe(400))
  it('variación', () => { expect(P.variacion(110, 100)).toBe(10); expect(P.variacion(5, 0)).toBeNull() })
})

import { describe, it, expect } from 'vitest'
import { ritmoMejora, proyeccion, mejorSemana, ejercicioEstrella, zonasRepeticiones } from './avanzadas.js'

describe('estadísticas avanzadas', () => {
  const puntos = [{ fecha: '2026-10-01', valor: 100 }, { fecha: '2026-10-31', valor: 103 }, { fecha: '2026-11-30', valor: 106 }]

  it('ritmo de mejora lineal: 3 kg al mes ≈ 3 %', () => {
    const r = ritmoMejora(puntos, '2026-12-01', 90)
    expect(r.kgMes).toBeCloseTo(3, 1)
    expect(r.porcentajeMes).toBeCloseTo(3, 1)
  })
  it('sin datos suficientes devuelve null', () => {
    expect(ritmoMejora(puntos.slice(0, 2), '2026-12-01')).toBeNull()
    expect(proyeccion(null)).toBeNull()
  })
  it('la proyección no pasa del +15 % ni baja del valor actual', () => {
    expect(proyeccion({ actual: 100, pendiente: 1 }, 90)).toBe(115)
    expect(proyeccion({ actual: 100, pendiente: -1 }, 90)).toBe(100)
    expect(proyeccion({ actual: 100, pendiente: 0.05 }, 90)).toBe(104.5)
  })
  it('mejor semana por volumen', () => {
    const s = [{ fecha: '2026-12-01', peso_kg: 100, repeticiones: 5 }, { fecha: '2026-12-08', peso_kg: 50, repeticiones: 5 }, { fecha: '2026-12-09', peso_kg: 50, repeticiones: 5 }]
    expect(mejorSemana(s)).toMatchObject({ semana: '2026-11-30', volumen: 500 })
  })
  it('ejercicio estrella y zonas de repeticiones', () => {
    const s = [
      { ejercicio_id: 'a', nombre: 'Sentadilla', fecha: '2026-11-01', rm: 100, repeticiones: 5 },
      { ejercicio_id: 'a', nombre: 'Sentadilla', fecha: '2026-12-01', rm: 110, repeticiones: 8 },
      { ejercicio_id: 'b', nombre: 'Banca', fecha: '2026-11-01', rm: 80, repeticiones: 15 },
      { ejercicio_id: 'b', nombre: 'Banca', fecha: '2026-12-01', rm: 82, repeticiones: 10 },
    ]
    expect(ejercicioEstrella(s, [])).toMatchObject({ id: 'a', mejora: 10 })
    expect(zonasRepeticiones(s)).toEqual({ fuerza: 25, hipertrofia: 50, resistencia: 25 })
  })
})

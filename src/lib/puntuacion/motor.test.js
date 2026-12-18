import { describe, it, expect } from 'vitest'
import * as M from './motor.js'

const LUNES = '2026-12-14'
const perfil = { nivel: 'intermedio', sexo: 'hombre', peso_kg: 80, dias_entreno_semana: 3, objetivo_kcal: 2500, objetivo_proteina_g: 150 }
const serie = (fecha, rm, extra = {}) => ({ fecha, ejercicio_id: 2, nombre: 'Press de banca', grupo: 'pecho', oficial: true, anulada: false, rm, es_record: false, ...extra })

describe('Pilar A · Progreso', () => {
  it('mejora del 5 % sobre el test = 50 puntos (intermedio)', () => {
    const A = M.pilarProgreso({ series: [serie('2026-12-15', 105)], tests: [{ ejercicio_id: 2, rm: 100 }], nivel: 'intermedio' }, LUNES)
    expect(A.puntos).toBe(50)
  })
  it('el principiante multiplica ×1,5 y el avanzado ×0,7', () => {
    const d = { series: [serie('2026-12-15', 104)], tests: [{ ejercicio_id: 2, rm: 100 }] }
    expect(M.pilarProgreso({ ...d, nivel: 'principiante' }, LUNES).puntos).toBe(60)
    expect(M.pilarProgreso({ ...d, nivel: 'avanzado' }, LUNES).puntos).toBe(28)
  })
  it('la base es la media de las semanas anteriores', () => {
    const s = [serie('2026-12-01', 100), serie('2026-12-08', 110), serie('2026-12-15', 110)]
    expect(M.pilarProgreso({ series: s, tests: [], nivel: 'intermedio' }, LUNES).detalle[0].base).toBe(105)
  })
  it('una mejora > 10 % se limita y se marca para revisión', () => {
    const A = M.pilarProgreso({ series: [serie('2026-12-15', 130)], tests: [{ ejercicio_id: 2, rm: 100 }], nivel: 'principiante' }, LUNES)
    expect(A.enRevision).toBe(true)
    expect(A.puntos).toBe(100) // 10 % × 10 × 1,5 = 150 → tope de 100 por ejercicio
  })
  it('nunca resta puntos ni pasa de 400', () => {
    expect(M.pilarProgreso({ series: [serie('2026-12-15', 90)], tests: [{ ejercicio_id: 2, rm: 100 }], nivel: 'intermedio' }, LUNES).puntos).toBe(0)
    const muchas = [1, 2, 3, 4, 5, 6].map((id) => serie('2026-12-15', 120, { ejercicio_id: id }))
    const tests = [1, 2, 3, 4, 5, 6].map((id) => ({ ejercicio_id: id, rm: 100 }))
    expect(M.pilarProgreso({ series: muchas, tests, nivel: 'principiante' }, LUNES).puntos).toBe(400)
  })
})

describe('Pilar B · Consistencia', () => {
  it('cumplir el objetivo sin racha da 231', () => {
    const B = M.pilarConsistencia({ fechasEntreno: ['2026-12-14', '2026-12-16', '2026-12-18'], objetivo: 3 }, LUNES)
    expect(B.puntos).toBe(231)
  })
  it('6 semanas de racha dan el máximo de 300', () => {
    const f = []
    for (let w = 0; w <= 6; w++) for (const d of [0, 2, 4]) f.push(M.sumarDias(LUNES, -7 * w + d))
    const B = M.pilarConsistencia({ fechasEntreno: f, objetivo: 3 }, LUNES)
    expect(B.racha).toBe(6); expect(B.bonusRacha).toBe(30); expect(B.puntos).toBe(300)
  })
  it('el día comodín cuenta como entreno', () => {
    const B = M.pilarConsistencia({ fechasEntreno: ['2026-12-14', '2026-12-16'], objetivo: 3, comodines: ['2026-12-18'] }, LUNES)
    expect(B.sesiones).toBe(3); expect(B.usoComodin).toBe(true)
  })
  it('la mitad del objetivo, la mitad de la base', () => {
    expect(M.pilarConsistencia({ fechasEntreno: ['2026-12-14'], objetivo: 2 }, LUNES).puntos).toBe(115)
  })
})

describe('Pilar C · Nutrición', () => {
  it('7 días perfectos = 200', () => {
    const comidas = Array.from({ length: 7 }, (_, i) => ({ fecha: M.sumarDias(LUNES, i), kcal: 2500, proteinas_g: 160 }))
    expect(M.pilarNutricion({ comidas, objetivoKcal: 2500, objetivoProteina: 150 }, LUNES).puntos).toBe(200)
  })
  it('calorías fuera del ±10 % no suman ese apartado', () => {
    const C = M.pilarNutricion({ comidas: [{ fecha: LUNES, kcal: 1500, proteinas_g: 160 }], objetivoKcal: 2500, objetivoProteina: 150 }, LUNES)
    expect(C.diasKcal).toBe(0); expect(C.diasProteina).toBe(1)
  })
  it('comer por debajo del mínimo seguro no da puntos de calorías', () => {
    const C = M.pilarNutricion({ comidas: [{ fecha: LUNES, kcal: 1300, proteinas_g: 160 }], objetivoKcal: 1400, objetivoProteina: 150, kcalMinimo: 1500 }, LUNES)
    expect(C.diasKcal).toBe(0)
    expect(C.diasBajoMinimo).toBe(1)
  })
  it('sin registros, 0', () => expect(M.pilarNutricion({ comidas: [], objetivoKcal: 2500, objetivoProteina: 150 }, LUNES).puntos).toBe(0))
})

describe('Pilar D · Bonus', () => {
  it('récords, apoyo y descanso con sus topes', () => {
    const D = M.pilarBonus({ records: 5, reaccionesDadas: 50, actividad: Array.from({ length: 7 }, (_, i) => ({ fecha: M.sumarDias(LUNES, i), horas_sueno: 8 })),
      datosReto: { sesiones: 0, series: 0, diasPasos: 0, diasPorGrupo: { piernas: 0 } } }, LUNES)
    expect(D.detalle).toEqual({ records: 45, reto: 0, descanso: 15, apoyo: 20 })
    expect(D.puntos).toBe(80)
  })
  it('el reto rota cada semana', () => {
    expect(M.retoDeLaSemana(LUNES).id).not.toBe(M.retoDeLaSemana(M.sumarDias(LUNES, 7)).id)
  })
})

describe('Puntuación total y antitrampas', () => {
  it('nunca supera 1000', () => {
    const r = M.puntuacionSemanal({ perfil, series: [], tests: [], comidas: [], actividad: [] }, LUNES)
    expect(r.total).toBe(0)
  })
  it('los ejercicios propios y las series anuladas no compiten', () => {
    const datos = { perfil, tests: [{ ejercicio_id: 2, rm: 100 }], comidas: [], actividad: [],
      series: [serie('2026-12-15', 108, { anulada: true }), serie('2026-12-15', 109, { ejercicio_id: 99, oficial: false })] }
    expect(M.puntuacionSemanal(datos, LUNES).progreso).toBe(0)
  })
  it('un 1RM imposible para tu peso se descarta', () => {
    const datos = { perfil, tests: [{ ejercicio_id: 2, rm: 100 }], comidas: [], actividad: [], series: [serie('2026-12-15', 300)] }
    expect(M.puntuacionSemanal(datos, LUNES).progreso).toBe(0)
  })
  it('caso completo con desglose', () => {
    const datos = { perfil, tests: [{ ejercicio_id: 2, rm: 100 }], actividad: [], reaccionesDadas: 3,
      comidas: [{ fecha: '2026-12-15', kcal: 2450, proteinas_g: 155 }],
      series: ['2026-12-14', '2026-12-16', '2026-12-18'].map((f, i) => serie(f, 102 + i, { es_record: true })) }
    const r = M.puntuacionSemanal(datos, LUNES)
    expect(r.progreso).toBe(40)
    expect(r.consistencia).toBe(231)
    expect(r.total).toBe(r.progreso + r.consistencia + r.nutricion + r.bonus)
    expect(r.desglose.bonus.detalle.records).toBe(45)
    expect(r.total).toBeLessThanOrEqual(1000)
  })
})

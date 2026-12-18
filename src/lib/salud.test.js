import { describe, it, expect, vi } from 'vitest'
vi.mock('./supabase.js', () => ({ supabase: {} }))
vi.mock('./nativo.js', () => ({ esNativa: () => false, plataforma: () => 'web' }))
import { porDia, suenoPorDia, filasActividad } from './salud.js'

describe('importar de Apple Salud / Health Connect', () => {
  it('suma los buckets por día local', () => {
    const r = porDia([{ startDate: '2026-12-10T00:00:00', value: 8000.4 }, { startDate: '2026-12-11T00:00:00', value: 1200 }])
    expect(r['2026-12-10']).toBeCloseTo(8000.4)
    expect(r['2026-12-11']).toBe(1200)
  })
  it('cuenta solo el tiempo dormido y lo asigna al día en que te despiertas', () => {
    const r = suenoPorDia([
      { startDate: '2026-12-10T23:00:00', endDate: '2026-12-11T03:00:00', value: 240, unit: 'minute', sleepState: 'deep' },
      { startDate: '2026-12-11T03:00:00', endDate: '2026-12-11T03:30:00', value: 30, unit: 'minute', sleepState: 'awake' },
      { startDate: '2026-12-11T03:30:00', endDate: '2026-12-11T07:00:00', value: 210, unit: 'minute', sleepState: 'light' },
      { startDate: '2026-12-10T22:30:00', endDate: '2026-12-11T07:10:00', value: 520, unit: 'minute', sleepState: 'inBed' },
    ])
    expect(r).toEqual({ '2026-12-11': 7.5 })
  })
  it('crea filas solo con los datos que hay', () => {
    const f = filasActividad('u', { pasos: { '2026-12-10': 9000.6 }, sueno: { '2026-12-11': 7 } }, 'apple_salud')
    expect(f).toEqual([
      { user_id: 'u', fecha: '2026-12-10', origen: 'apple_salud', pasos: 9001 },
      { user_id: 'u', fecha: '2026-12-11', origen: 'apple_salud', horas_sueno: 7 },
    ])
  })
})

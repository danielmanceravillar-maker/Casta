import { describe, it, expect } from 'vitest'
import { horaLocal, avisosPendientes } from './recordatorios.js'

const base = {
  zona: 'Europe/Madrid', entreno: true, entreno_hora: '19:00', entreno_dias: [1, 2, 3, 4, 5],
  comida: true, comida_hora: '21:30', semana: true, semana_hora: '19:00', enviado: {},
}

describe('recordatorios', () => {
  it('calcula la hora de Madrid (invierno, UTC+1)', () => {
    const h = horaLocal(new Date('2026-12-18T18:05:00Z'))
    expect(h).toEqual({ fecha: '2026-12-18', dia: 5, minutos: 19 * 60 + 5 })
  })

  it('avisa de entrenar a su hora en un día elegido', () => {
    expect(avisosPendientes(base, new Date('2026-12-18T18:05:00Z')).tipos).toEqual(['entreno'])
  })

  it('no avisa antes de la hora ni pasada la ventana de 3 horas', () => {
    expect(avisosPendientes(base, new Date('2026-12-18T17:50:00Z')).tipos).toEqual([])
    expect(avisosPendientes({ ...base, comida: false }, new Date('2026-12-18T21:10:00Z')).tipos).toEqual([])
  })

  it('no repite el mismo día ni avisa si ya entrenó', () => {
    const ahora = new Date('2026-12-18T18:05:00Z')
    expect(avisosPendientes({ ...base, enviado: { entreno: '2026-12-18' } }, ahora).tipos).toEqual([])
    expect(avisosPendientes(base, ahora, { entreno: true }).tipos).toEqual([])
  })

  it('no avisa de entrenar en días no elegidos (sábado)', () => {
    expect(avisosPendientes(base, new Date('2026-12-19T18:05:00Z')).tipos).toEqual([])
  })

  it('el domingo avisa del cierre de semana', () => {
    expect(avisosPendientes(base, new Date('2026-12-20T18:30:00Z')).tipos).toEqual(['semana'])
  })

  it('avisa de la comida si no ha apuntado nada', () => {
    const ahora = new Date('2026-12-18T20:40:00Z') // 21:40 en Madrid
    expect(avisosPendientes(base, ahora).tipos).toEqual(['entreno', 'comida'])
    expect(avisosPendientes(base, ahora, { comida: true }).tipos).toEqual(['entreno'])
  })

  it('respeta otra zona horaria (Ciudad de México)', () => {
    const mx = { ...base, zona: 'America/Mexico_City' }
    expect(avisosPendientes(mx, new Date('2026-12-18T18:05:00Z')).tipos).toEqual([]) // 12:05 allí
    expect(avisosPendientes(mx, new Date('2026-12-19T01:05:00Z')).tipos).toEqual(['entreno']) // 19:05 del viernes
  })
})

// ¿La app corre dentro de la app nativa (iPhone/Android, Capacitor) o en el navegador?
import { Capacitor } from '@capacitor/core'

export const esNativa = () => Capacitor.isNativePlatform()
/** 'ios' | 'android' | 'web' */
export const plataforma = () => Capacitor.getPlatform()

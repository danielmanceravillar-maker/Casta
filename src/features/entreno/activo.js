// Guarda en el móvil el entreno en curso, para no perderlo si se cierra la app
const CLAVE = 'casta.entrenoActivo'
export const leerActivo = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) } catch { return null } }
export const guardarActivo = (datos) => localStorage.setItem(CLAVE, JSON.stringify(datos))
export const borrarActivo = () => localStorage.removeItem(CLAVE)

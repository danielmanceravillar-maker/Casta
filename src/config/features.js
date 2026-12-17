// Interruptores de la app. Poner una sección en false la oculta sin romper el resto.
export const FEATURES = {
  progreso: true,
  ligas: true,
  gimnasios: true,
  nutricion: true,
  loginGoogle: false, // activar cuando Google Cloud esté configurado
  videosOpcionales: true,
  premium: false,   // Fase 9: se activará cuando haya usuarios
  anuncios: false,  // Fase 9
}

// Reglas generales (ajustables sin tocar el resto del código)
export const REGLAS = {
  edadMinima: 14,
  miembrosLigaMin: 2,
  miembrosLigaMax: 12,
  semanasPorTemporada: 4,
  gimnasiosParaActivarProvincia: 5,
  usuariosMinimosRankingGimnasio: 10,
  diasEsperaCambioGimnasio: 30,
}

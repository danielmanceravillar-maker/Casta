import { Link } from 'react-router-dom'

// BORRADOR. Debe revisarlo un profesional antes de abrir la app al público.
const TEXTOS = {
  privacidad: {
    titulo: 'Política de privacidad',
    parrafos: [
      'Responsable: el titular de CASTA (datos de contacto pendientes).',
      'Datos que tratamos: email, alias y, con tu consentimiento explícito, datos de salud (sexo, edad, peso, altura, medidas, entrenamientos, nutrición, pasos y sueño).',
      'Finalidad: calcular tu progreso y tu puntuación. Nunca vendemos tus datos.',
      'Quién los ve: solo tú. En ligas y rankings solo aparece tu alias y tu puntuación, nunca tu peso ni tus medidas. Puedes permanecer en privado.',
      'Tus derechos: acceder, corregir, exportar y borrar tus datos y tu cuenta en cualquier momento.',
      'Edad mínima: 14 años.',
    ],
  },
  terminos: {
    titulo: 'Términos de uso',
    parrafos: [
      'CASTA es una herramienta de motivación. No sustituye el consejo de un médico, nutricionista o entrenador.',
      'Entrena con seguridad: la app nunca te pedirá probar tu máximo de una repetición.',
      'Registra datos reales. Los registros imposibles o reportados pueden revisarse o anularse.',
      'Respeta a los demás en ligas y comentarios.',
    ],
  },
}

export default function Legal({ tipo }) {
  const t = TEXTOS[tipo]
  return (
    <div className="mx-auto max-w-md px-6 py-10">
      <Link to="/" className="text-sm text-oro">← Volver</Link>
      <h1 className="mt-4 font-titulo text-2xl font-semibold">{t.titulo}</h1>
      <p className="mt-1 text-xs text-baja">Borrador pendiente de revisión legal.</p>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-suave">
        {t.parrafos.map((p) => <p key={p}>{p}</p>)}
      </div>
    </div>
  )
}

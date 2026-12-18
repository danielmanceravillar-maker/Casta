import { TITULAR as T, ACTUALIZADO } from '../../config/legal.js'

// Textos legales de CASTA. Redactados para España (RGPD, LOPDGDD y LSSI).
// Deben revisarlos un abogado o consultor de protección de datos antes del lanzamiento público.
// Formato: cada sección tiene un título y una lista de párrafos; un párrafo puede ser { lista: [...] }.

export const LEGAL = {
  privacidad: {
    titulo: 'Política de privacidad',
    intro: 'En CASTA tus datos son tuyos. Aquí te explicamos, sin letra pequeña, qué datos guardamos, para qué, quién los ve y cómo puedes llevártelos o borrarlos.',
    secciones: [
      { t: '1. Quién es el responsable', p: [
        `Responsable del tratamiento: ${T.nombre}, con NIF ${T.nif} y domicilio en ${T.domicilio}.`,
        `Contacto para cualquier tema de privacidad: ${T.email}.`,
      ] },
      { t: '2. Qué datos tratamos', p: [
        { lista: [
          'Datos de tu cuenta: email y contraseña (la contraseña se guarda cifrada; nadie puede leerla).',
          'Datos de perfil: alias, provincia, gimnasio, nivel y si quieres aparecer en los rankings públicos o en privado.',
          'Datos de salud (categoría especial): sexo, edad, peso, altura, medidas corporales, fotos de progreso, test de fuerza, entrenamientos, récords, comidas, calorías, pasos y sueño.',
          'Vídeos de verificación: solo si tú decides subirlos (son opcionales).',
          'Datos técnicos: el identificador de los avisos de tu móvil si los activas, y registros de seguridad del servidor.',
        ] },
      ] },
      { t: '3. Para qué los usamos y con qué base legal', p: [
        { lista: [
          'Darte el servicio (cuenta, entrenos, progreso, ligas y gimnasios): ejecución del contrato que aceptas al registrarte (art. 6.1.b RGPD).',
          'Tratar tus datos de salud para calcular tu progreso, tu fuerza relativa y tu puntuación: tu consentimiento explícito (art. 9.2.a RGPD), que das en el registro y puedes retirar cuando quieras borrando tu cuenta.',
          'Enviarte recordatorios al móvil: tu consentimiento, que das al activarlos y puedes quitar en Ajustes.',
          'Evitar trampas y proteger la app (topes de datos imposibles, reportes, seguridad): interés legítimo en que la competición sea justa (art. 6.1.f RGPD).',
        ] },
        'No vendemos tus datos. No hacemos publicidad personalizada. No tomamos decisiones automatizadas con efectos legales sobre ti: la puntuación solo sirve para el juego.',
      ] },
      { t: '4. Quién ve tus datos', p: [
        { lista: [
          'Solo tú ves tu peso, medidas, fotos, comidas, calorías y datos de salud. Nunca se enseñan a nadie, tampoco a tu gimnasio.',
          'Tus compañeros de liga ven tu alias, tu puntuación, tus puntos por pilar y tus récords (peso y repeticiones de los ejercicios).',
          'En los rankings de gimnasios solo apareces con tu alias si elegiste “Con mi alias”. Si estás en privado, cuentas para la media del gimnasio pero no sales en las listas.',
          'Los administradores de tu gimnasio pueden ver los récords recientes de sus miembros y sus vídeos de verificación para revisar trampas.',
          'No existen rankings públicos de pérdida de peso ni de calorías.',
        ] },
      ] },
      { t: '5. Edad mínima', p: [
        'Para usar CASTA tienes que tener al menos 14 años (art. 7 de la Ley Orgánica 3/2018). Si eres menor de 14 años no puedes registrarte. Si detectamos una cuenta de un menor de 14 años, la borraremos.',
        'A los menores de 18 años la app nunca les propone déficit calórico.',
      ] },
      { t: '6. Proveedores que nos ayudan (encargados del tratamiento)', p: [
        { lista: [
          'Supabase: base de datos, inicio de sesión y almacenamiento de archivos. Tus datos se guardan en servidores de la Unión Europea (Irlanda).',
          'Vercel: aloja la página web de la app. Puede tratar datos técnicos de conexión (como la dirección IP) en Estados Unidos, con las garantías del Marco de Privacidad de Datos UE-EE. UU. y cláusulas contractuales tipo.',
          'Servicios de avisos del navegador (Google, Apple, Mozilla o Microsoft, según tu móvil): solo si activas los recordatorios. Reciben un identificador técnico y el aviso cifrado, nunca tus datos de salud.',
        ] },
        'Las fuentes de letra y los iconos están dentro de la propia app: no se envía nada a terceros para mostrarlos.',
      ] },
      { t: '7. Cuánto tiempo los guardamos', p: [
        'Mientras tengas la cuenta. Si la borras desde Ajustes, tus datos se eliminan en ese momento. Las copias de seguridad técnicas se sobrescriben en un plazo máximo de 30 días.',
        'Si una cuenta pasa 24 meses sin usarse, podremos avisarte por email y borrarla.',
      ] },
      { t: '8. Tus derechos', p: [
        'Puedes acceder, corregir, borrar, oponerte, limitar el tratamiento, llevarte tus datos (portabilidad) y retirar tu consentimiento en cualquier momento.',
        { lista: [
          'Descargar todos tus datos: Ajustes → Tus datos → Descargar mis datos.',
          'Borrar tu cuenta y todo su contenido: Ajustes → Tus datos → Borrar mi cuenta.',
          'Corregir tus datos: desde cada sección de la app o en Ajustes.',
          `Cualquier otra petición: escríbenos a ${T.email}. Te responderemos en un plazo máximo de un mes.`,
        ] },
        'Si crees que no hemos tratado bien tus datos, puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).',
      ] },
      { t: '9. Seguridad', p: [
        'Todas las conexiones van cifradas (HTTPS). Cada usuario solo puede leer sus propios datos gracias a reglas de seguridad en la propia base de datos. Las contraseñas se guardan cifradas.',
      ] },
      { t: '10. Cookies y almacenamiento', p: [
        'CASTA no usa cookies de publicidad ni de analítica. Solo guarda en tu dispositivo lo imprescindible para funcionar. Más detalle en la política de cookies.',
      ] },
      { t: '11. Cambios', p: [
        'Si cambiamos algo importante de esta política te avisaremos dentro de la app antes de que se aplique.',
      ] },
    ],
    pie: `Última actualización: ${ACTUALIZADO}.`,
  },

  terminos: {
    titulo: 'Términos de uso',
    intro: 'Estas son las reglas de CASTA. Al crear tu cuenta las aceptas. Están escritas para que se entiendan.',
    secciones: [
      { t: '1. Qué es CASTA', p: [
        `CASTA es una app de motivación para el gimnasio, ofrecida por ${T.nombre} (NIF ${T.nif}). Te ayuda a registrar tus entrenos y a competir con tus amigos y tu gimnasio. Gana quien más mejora y más constante es.`,
      ] },
      { t: '2. Tu cuenta', p: [
        { lista: [
          'Tienes que tener al menos 14 años.',
          'Una cuenta por persona. Tus datos tienen que ser reales.',
          'Eres responsable de guardar tu contraseña. Si crees que alguien ha entrado en tu cuenta, cámbiala y avísanos.',
        ] },
      ] },
      { t: '3. Salud y seguridad', p: [
        'CASTA NO sustituye a un médico, nutricionista, fisioterapeuta ni entrenador personal. La información de la app es orientativa y no es consejo médico.',
        { lista: [
          'Consulta a un profesional antes de empezar un programa de entrenamiento o de cambiar tu alimentación, sobre todo si tienes alguna lesión, enfermedad, estás embarazada o eres menor de edad.',
          'La app nunca te pedirá probar tu máximo de una repetición: el 1RM se estima con series normales.',
          'Para cuando sientas dolor, mareo o cualquier síntoma raro.',
          'La app no permite objetivos de calorías por debajo de mínimos seguros, y los días por debajo de ese mínimo no dan puntos.',
          'Entrenas bajo tu propia responsabilidad.',
        ] },
      ] },
      { t: '4. Juego limpio', p: [
        { lista: [
          'Registra solo lo que de verdad has hecho.',
          'La app rechaza datos imposibles y marca para revisión las mejoras sospechosas.',
          'Los creadores de ligas y los administradores de gimnasios pueden revisar los reportes y anular registros falsos. Los vídeos de verificación son opcionales y dan la insignia “verificado”.',
          'Si haces trampas de forma repetida podremos anular tus puntos, sacarte de rankings o cerrar tu cuenta.',
        ] },
      ] },
      { t: '5. Lo que subes (fotos, vídeos, comentarios)', p: [
        'Lo que subes sigue siendo tuyo. Nos das permiso solo para guardarlo y mostrarlo a quien corresponda dentro de la app (por ejemplo, el vídeo de un récord a tus compañeros de gimnasio). Puedes borrarlo cuando quieras.',
        'No subas fotos ni vídeos de otras personas sin su permiso, ni contenido ofensivo, sexual, violento o ilegal. Respeta a los demás en ligas y comentarios.',
      ] },
      { t: '6. Gimnasios', p: [
        'Las clasificaciones de gimnasios son un juego basado en los datos de sus miembros. No son una valoración oficial de la calidad de ningún gimnasio. Los gimnasios nunca ven tus datos de salud.',
        'Solo puedes pertenecer a un gimnasio a la vez y, después de unirte, tienes que esperar 30 días para cambiar.',
      ] },
      { t: '7. Precio', p: [
        'CASTA es gratis. Si algún día hay funciones de pago, serán opcionales y pagar nunca dará ventaja en la competición. Te avisaremos antes.',
      ] },
      { t: '8. Responsabilidad', p: [
        'Hacemos todo lo posible para que CASTA funcione bien y tus datos estén seguros, pero la app se ofrece “tal cual” y puede tener fallos o interrupciones. No somos responsables de lesiones o daños derivados del entrenamiento o de la alimentación. Nada de esto limita los derechos que te reconoce la ley como consumidor.',
      ] },
      { t: '9. Darte de baja', p: [
        'Puedes borrar tu cuenta cuando quieras desde Ajustes. Podemos suspender una cuenta que incumpla estas reglas, avisándote del motivo.',
      ] },
      { t: '10. Cambios y ley aplicable', p: [
        'Si cambiamos estos términos te avisaremos en la app. Se rigen por la ley española. Si eres consumidor, podrás acudir a los tribunales de tu domicilio.',
      ] },
    ],
    pie: `Última actualización: ${ACTUALIZADO}.`,
  },

  aviso: {
    titulo: 'Aviso legal',
    intro: 'Información exigida por la Ley 34/2002 de Servicios de la Sociedad de la Información (LSSI).',
    secciones: [
      { t: 'Titular', p: [
        { lista: [
          `Titular: ${T.nombre}`,
          `NIF: ${T.nif}`,
          `Domicilio: ${T.domicilio}`,
          `Email: ${T.email}`,
          `Sitio web: ${T.web}`,
        ] },
      ] },
      { t: 'Propiedad intelectual', p: [
        'El nombre CASTA, el diseño, el logotipo y el código de la app pertenecen a su titular. No se pueden copiar ni usar con fines comerciales sin permiso.',
      ] },
      { t: 'Responsabilidad', p: [
        'El titular no se hace responsable del mal uso de la app ni de los contenidos que suban los usuarios, aunque los retirará en cuanto tenga conocimiento de que son ilícitos.',
      ] },
    ],
    pie: `Última actualización: ${ACTUALIZADO}.`,
  },

  cookies: {
    titulo: 'Política de cookies',
    intro: 'CASTA no usa cookies de publicidad, de analítica ni de redes sociales. Por eso no te mostramos un aviso de cookies.',
    secciones: [
      { t: 'Qué guardamos en tu dispositivo', p: [
        'Solo almacenamiento técnico imprescindible para que la app funcione (exento de consentimiento según el art. 22.2 de la LSSI):',
        { lista: [
          'Tu sesión iniciada, para no pedirte la contraseña cada vez.',
          'Si ya viste la bienvenida y el tutorial.',
          'El entreno que tienes a medias, para no perderlo si cierras la app.',
          'El código de una liga o gimnasio al que te han invitado, hasta que te registras.',
          'Los archivos de la app (para que cargue rápido y funcione con mala conexión).',
        ] },
        'Puedes borrarlo todo desde los ajustes de tu navegador. Si lo haces, tendrás que volver a iniciar sesión.',
      ] },
    ],
    pie: `Última actualización: ${ACTUALIZADO}.`,
  },
}

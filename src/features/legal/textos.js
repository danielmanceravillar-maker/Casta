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
          'Retos patrocinados: si te unes a uno, guardamos que aceptaste sus bases, tu progreso en el reto, si aceptas que te contactemos para un premio, y si viste el reto o abriste la web de la marca (una vez al día, para el informe de la marca).',
          'Datos técnicos: el identificador de los avisos de tu móvil si los activas, y registros de seguridad del servidor.',
        ] },
      ] },
      { t: '3. Para qué los usamos y con qué base legal', p: [
        { lista: [
          'Darte el servicio (cuenta, entrenos, progreso, ligas y gimnasios): ejecución del contrato que aceptas al registrarte (art. 6.1.b RGPD).',
          'Tratar tus datos de salud para calcular tu progreso, tu fuerza relativa y tu puntuación: tu consentimiento explícito (art. 9.2.a RGPD), que das en el registro y puedes retirar cuando quieras borrando tu cuenta.',
          'Enviarte recordatorios al móvil: tu consentimiento, que das al activarlos y puedes quitar en Ajustes.',
          'Gestionar tu suscripción Premium si la contratas (estado, plan y fechas): ejecución del contrato (art. 6.1.b RGPD). Las facturas se conservan porque lo exige la ley fiscal (art. 6.1.c RGPD).',
          'Mostrar anuncios de Google, solo si lo aceptas: tu consentimiento (art. 6.1.a RGPD), que puedes retirar en Perfil. Si no lo aceptas, solo ves anuncios propios de CASTA, sin cookies ni seguimiento. Los usuarios Premium no ven anuncios.',
          'Gestionar los retos patrocinados en los que te apuntas y entregarte el premio: ejecución de las bases que aceptas al unirte (art. 6.1.b RGPD). Usar tu email para avisarte de un premio: solo si marcas esa casilla (consentimiento, art. 6.1.a RGPD).',
          'Medir cuántas personas ven un reto, se apuntan y lo completan para dar a la marca un informe con cifras de conjunto: interés legítimo en poder ofrecer retos gratuitos con premio (art. 6.1.f RGPD). El informe es anónimo y agrupa a menos de 5 personas en «Otras».',
          'Evitar trampas y proteger la app (topes de datos imposibles, reportes, seguridad): interés legítimo en que la competición sea justa (art. 6.1.f RGPD).',
        ] },
        'No vendemos tus datos. Nunca usamos tus datos de salud (peso, medidas, comidas, entrenos) para anuncios. No tomamos decisiones automatizadas con efectos legales sobre ti: la puntuación solo sirve para el juego.',
      ] },
      { t: '4. Quién ve tus datos', p: [
        { lista: [
          'Solo tú ves tu peso, medidas, fotos, comidas, calorías y datos de salud. Nunca se enseñan a nadie, tampoco a tu gimnasio.',
          'Tus compañeros de liga ven tu alias, tu puntuación, tus puntos por pilar y tus récords (peso y repeticiones de los ejercicios).',
          'En los rankings de gimnasios solo apareces con tu alias si elegiste “Con mi alias”. Si estás en privado, cuentas para la media del gimnasio pero no sales en las listas.',
          'Los administradores de tu gimnasio pueden ver los récords recientes de sus miembros y sus vídeos de verificación para revisar trampas.',
          'Si tu gimnasio tiene el plan Gimnasio Pro, en su liga interna los socios ven tu alias, los días que entrenas y tus series (solo si elegiste aparecer con tu alias). La administración del gimnasio ve estadísticas de conjunto (socios activos, horas punta, ejercicios más usados), nunca quién es quién ni datos de salud.',
          'Las marcas que patrocinan un reto solo reciben números de conjunto (por ejemplo, «120 participantes, 45 lo completaron»). Nunca reciben tu nombre, tu alias, tu email ni datos de salud. Si ganas un premio, es CASTA quien te escribe; solo daremos tus datos a la marca si tú nos lo permites para el envío.',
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
          'Stripe (Irlanda): cobra las suscripciones Premium y la cuota de Gimnasio Pro. Tu tarjeta la escribes en la página segura de Stripe y nunca llega a CASTA; nosotros solo guardamos el estado de tu suscripción. Stripe es responsable de sus propios datos de pago según su política de privacidad.',
          'Google (AdSense): solo si se activan los anuncios de Google y tú los aceptas. Nunca recibe tus datos de salud.',
          'Anthropic (Estados Unidos): solo si usas «Foto» para registrar una comida. La foto y la nota que escribas se envían a su IA (Claude) para estimar alimentos, calorías y macros. CASTA no guarda la foto, y Anthropic actúa como encargado del tratamiento: según sus condiciones para empresas no la usa para entrenar sus modelos y la borra de sus sistemas en un plazo corto (normalmente 30 días). La transferencia se ampara en cláusulas contractuales tipo. Solo apuntamos que has usado una foto (para el límite diario y el coste).',
          'Apple Salud y Google Health Connect: solo en la app del móvil y si tú lo activas. CASTA lee tus pasos, calorías activas y sueño (nunca escribe nada) y los guarda en tu cuenta para Mi progreso. Puedes quitar el permiso en los ajustes del móvil cuando quieras.',
        ] },
        'Las fuentes de letra y los iconos están dentro de la propia app: no se envía nada a terceros para mostrarlos.',
      ] },
      { t: '7. Cuánto tiempo los guardamos', p: [
        'Mientras tengas la cuenta. Si la borras desde Ajustes, tus datos se eliminan en ese momento. Las copias de seguridad técnicas se sobrescriben en un plazo máximo de 30 días.',
        'Si una cuenta pasa 24 meses sin usarse, podremos avisarte por email y borrarla.',
        'Si pagaste Premium, los datos de facturación se guardan el tiempo que exige la ley (hasta 6 años), aunque borres la cuenta.',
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
      { t: '6 bis. Gimnasio Pro (cuota para gimnasios)', p: [
        'Gimnasio Pro es una suscripción mensual que contrata la administración de un gimnasio (un negocio, no un consumidor). Incluye una liga interna con la marca del gimnasio y estadísticas avanzadas de conjunto.',
        { lista: [
          'Precio: el que aparece en el panel del gimnasio antes de pagar, con IVA incluido. Se cobra por adelantado cada mes con Stripe y se renueva sola hasta que se cancele. Las facturas, con los datos fiscales del gimnasio, se descargan desde «Tarjeta, facturas y cancelar».',
          'Prueba gratis: si la ofrecemos, una por gimnasio. Se puede cancelar sin coste antes de que termine.',
          'Cancelar: cuando quieras desde el panel. Pro sigue activo hasta el final del mes pagado. Al ser un servicio entre empresas no hay derecho de desistimiento de 14 días, salvo que la ley diga otra cosa.',
          'Pagar Gimnasio Pro nunca da puntos ni mejora el puesto del gimnasio en la clasificación de su provincia.',
          'El gimnasio se compromete a usar las estadísticas solo para mejorar su servicio y a no intentar identificar a sus socios con ellas.',
        ] },
      ] },
      { t: '6 ter. Retos patrocinados', p: [
        'Algunas marcas patrocinan retos con premio. Apuntarse es gratis y voluntario, y cada reto tiene sus propias bases, que verás y aceptarás antes de unirte. Si algo de las bases contradice estos términos, para ese reto mandan las bases.',
        { lista: [
          'Los retos cuentan tus entrenos normales; no dan puntos de liga ni cambian ninguna clasificación.',
          'Para recibir un premio tienes que haber aceptado que te contactemos. Si eres menor de 18 años, necesitarás el permiso de tu madre, padre o tutor para recibirlo.',
          'Si haces trampas en un reto, te excluiremos y perderás el premio.',
          'Puedes salir de un reto cuando quieras; se borra tu progreso en ese reto.',
        ] },
      ] },
      { t: '7. Precio y CASTA Premium', p: [
        'CASTA es gratis, y lo esencial (registrar entrenos y comidas, Mi progreso, ligas, gimnasios y la puntuación) lo será siempre e igual para todos.',
        'CASTA Premium es una suscripción opcional que solo añade extras que no afectan a la competición: estadísticas avanzadas, temas, insignias, historial completo, ligas más grandes y no ver anuncios. Pagar nunca da puntos ni ventaja.',
        { lista: [
          'Precio: el que ves en la pantalla de Premium antes de pagar, con IVA incluido. Se cobra con Stripe al inicio de cada periodo (mes o año) y se renueva sola hasta que la canceles.',
          'Prueba gratis: si la ofrecemos, solo una por persona. No se cobra nada hasta que termina; si cancelas antes, no pagas nada.',
          'Cancelar: cuando quieras desde Perfil → Tu plan, sin llamadas. Mantienes Premium hasta el final del periodo ya pagado y no se te vuelve a cobrar.',
          'Desistimiento: tienes 14 días desde la contratación para desistir y te devolvemos lo pagado. Escríbenos al email de contacto del aviso legal.',
          'Si un cobro falla, te damos unos días para actualizar la tarjeta antes de perder Premium.',
          'Cambios de precio: solo afectan a nuevas suscripciones o te avisaremos con al menos 30 días de antelación, para que puedas cancelar.',
          'Anuncios: los usuarios gratuitos pueden ver algún anuncio suave, solo en el resumen semanal y nunca al registrar entrenos o comidas. Los anuncios recompensados son siempre opcionales y su premio nunca afecta a la competición.',
        ] },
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
    intro: 'CASTA no usa cookies de analítica ni de redes sociales. Solo usaría cookies de publicidad de Google si se activan sus anuncios y tú das tu permiso.',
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
      { t: 'Anuncios (solo usuarios gratuitos)', p: [
        'Si activamos los anuncios de Google (AdSense), antes te preguntaremos. Solo si aceptas se cargarán sus cookies e identificadores, que sirven para elegir y medir los anuncios. Si dices que no, verás solo anuncios propios de CASTA, que no usan cookies ni te siguen. Puedes cambiar tu decisión en Perfil cuando quieras.',
        'Si pruebas un tema viendo un anuncio recompensado, guardamos en tu dispositivo hasta cuándo dura la prueba.',
      ] },
      { t: 'Pagos', p: [
        'Al pagar Premium vas a la página segura de Stripe (checkout.stripe.com). Stripe usa sus propias cookies técnicas para procesar el pago y prevenir fraudes, según su política de cookies.',
      ] },
    ],
    pie: `Última actualización: ${ACTUALIZADO}.`,
  },
}

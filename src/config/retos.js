// Plantilla de bases legales para un reto patrocinado (Fase 10).
// El administrador la rellena al crear el reto y puede editarla antes de publicarlo.
import { TITULAR } from './legal.js'

const fecha = (f) => (f ? new Date(`${f}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) : '[fecha]')

export function plantillaBases({ patrocinador = '[Marca]', titulo = '[Reto]', objetivo = '[objetivo]', inicio, fin, premio, ambito = 'toda España', maxParticipantes }) {
  return `BASES DEL RETO «${titulo}»

1. Organiza: ${TITULAR.nombre} (NIF ${TITULAR.nif}), titular de CASTA, con la colaboración de ${patrocinador} como patrocinador.

2. Quién puede participar: personas usuarias de CASTA con cuenta activa, mayores de 14 años, residentes en ${ambito}${maxParticipantes ? `, hasta un máximo de ${maxParticipantes} participantes por orden de inscripción` : ''}. Para recibir un premio, si eres menor de 18 años necesitarás el consentimiento de tu madre, padre o tutor.

3. Fechas: del ${fecha(inicio)} al ${fecha(fin)}, ambos incluidos (hora peninsular española).

4. Cómo se participa: unirse al reto en la app y aceptar estas bases. Es gratuito: no hace falta comprar nada ni tener Premium.

5. Objetivo: ${objetivo}. Cuentan los entrenos registrados en CASTA dentro de las fechas. Los registros anulados por moderación o claramente no reales no cuentan.

6. Premio: ${premio || '[describe el premio]'}. ${premio ? 'El premio no se puede cambiar por dinero. Si hay más personas que premios, se asignarán por orden de quien completó antes el reto, salvo que estas bases digan otra cosa.' : ''}

7. Entrega: solo podremos entregar el premio a quien haya marcado la casilla de contacto. CASTA te escribirá al email de tu cuenta en los 15 días siguientes al final del reto; si no respondes en 15 días, el premio pasa a la siguiente persona.

8. Tus datos: CASTA es responsable del tratamiento. Para gestionar el reto usamos tu participación y tu progreso. ${patrocinador} solo recibe datos agregados y anónimos (cuántas personas participan o completan), nunca tu nombre, email ni datos de salud. Tu email solo se usa para entregarte el premio si lo aceptas. Puedes salir del reto cuando quieras y ejercer tus derechos escribiendo a ${TITULAR.email}.

9. Juego limpio: participar en el reto no da puntos de liga ni cambia ninguna clasificación. CASTA puede excluir a quien haga trampas.

10. Cambios: si por causas ajenas el reto no puede seguir, CASTA podrá cambiarlo o cancelarlo avisando en la app.

11. Fiscalidad: si el premio supera el importe que marque la ley, se aplicarán las retenciones correspondientes.

12. Aceptación: al unirte aceptas estas bases. Ley aplicable: española.`
}

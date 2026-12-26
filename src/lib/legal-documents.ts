export type LegalLocale = 'es' | 'en';
export interface LegalSection { id: string; title: string; paragraphs: string[]; items?: string[] }
export interface LegalDocument { slug: string; title: string; summary: string; sections: LegalSection[] }
export const LEGAL_VERSION = '2026-12-26.2';
export const LEGAL_UPDATED = '2026-12-26';
export const legalDocuments: Record<LegalLocale, LegalDocument[]> = {
  "es": [
    {
      "slug": "politica-de-pagos-y-reservaciones",
      "title": "Política de pagos y reservaciones",
      "summary": "Cómo comprar, confirmar una reserva, solicitar cambios y usar saldos a favor, sin limitar los derechos obligatorios del consumidor.",
      "sections": [
        {
          "id": "alcance-vigencia",
          "title": "1. Alcance y condiciones aplicables",
          "paragraphs": [
            "Esta política corresponde a los servicios ofrecidos bajo el nombre comercial Varsana Eco Yoga Aldea. La ficha del servicio y la confirmación precisan fecha, participantes, inclusiones y precio. Para consultas sobre el prestador o la facturación, escribe a contacto@varsana.com.",
            "Estas condiciones se aplican a compras realizadas desde la publicación de esta versión. No sustituyen retroactivamente las condiciones de compras anteriores. Para una compra previa se revisarán lo contratado y la ley aplicable; la vigencia comercial de 90 días aquí prevista no reduce un derecho o beneficio ya adquirido."
          ]
        },
        {
          "id": "precios-cupos",
          "title": "2. Precio total, participantes y disponibilidad",
          "paragraphs": [
            "Los precios se expresan en pesos colombianos, COP. Antes de pagar debes poder revisar el total, los conceptos incluidos y cualquier cargo aplicable. Consulta antes de continuar si una inclusión, exclusión o tarifa no resulta clara; no aceptes cobros adicionales que no te hayan sido informados y que no correspondan conforme a la ley.",
            "Los cupos se cuentan por persona. Una tarifa de pareja o grupo se aplica según el número de personas y las condiciones de la ficha; su nombre no convierte un cupo individual en dos entradas. El total y la cantidad de asistentes elegidos deben coincidir con el resumen de compra.",
            "Abrir un formulario, consultar disponibilidad o iniciar el pago no garantiza un cupo definitivo. Las órdenes pendientes pueden expirar internamente y liberar disponibilidad si la compra no se completa."
          ]
        },
        {
          "id": "pago-confirmacion",
          "title": "3. Compra directa y confirmación del pago",
          "paragraphs": [
            "Los eventos y pasadías habilitados para compra directa se pagan al 100 % mediante Bold. La confirmación de la reserva depende de que el servidor verifique el pago aprobado; el sistema envía la confirmación al correo indicado. La pantalla de retorno, un débito bancario o una captura por sí solos no sustituyen esa verificación. No necesitas enviar una captura por WhatsApp para confirmar una compra correctamente aprobada.",
            "Si ves un débito pero no tienes confirmación, no repitas el pago antes de consultar al equipo. Revisa la carpeta de correo no deseado y comunica la referencia de la orden, fecha, importe y correo de compra a contacto@varsana.com o al +57 3214538242. No envíes números completos de tarjetas, códigos de seguridad ni contraseñas.",
            "Un pago que requiera revisión manual, por ejemplo después de expirar la orden, debe ser conciliado por el equipo antes de confirmar el servicio. Si no puede prestarse, se gestionará la solución y la devolución que corresponda; el débito no autoriza a prometer un cupo inexistente."
          ]
        },
        {
          "id": "reservas-asistidas",
          "title": "4. Hospedaje, voluntariado y grupos",
          "paragraphs": [
            "El hospedaje y el voluntariado requieren cotización o revisión y aceptación del equipo. Una consulta, solicitud de fechas o postulación al voluntariado no constituye una reserva confirmada. El equipo debe comunicar por escrito disponibilidad, condiciones económicas, servicios incluidos y forma de confirmación antes de que aceptes la propuesta.",
            "Para grupos de más de 10 personas, coordina directamente con el equipo. Dividir una misma reserva grupal en varias órdenes no cambia el número total de participantes a efectos de los plazos de modificación. Una condición particular debe quedar informada y aceptada antes de contratar y no puede desconocer derechos obligatorios."
          ]
        },
        {
          "id": "cambios-fecha",
          "title": "5. Cambios solicitados por la persona compradora",
          "paragraphs": [
            "Solicita el cambio por el canal oficial e identifica tu reserva y la nueva fecha deseada. Para reservas individuales o de hasta 10 personas, la solicitud debe recibirse con al menos 3 días calendario de antelación a la fecha reservada. Para grupos de más de 10 personas, el plazo es de al menos 15 días calendario. Se comparan la fecha de recepción de la solicitud y la fecha del servicio según el calendario de Colombia.",
            "Todo cambio está sujeto a disponibilidad y confirmación escrita del equipo; enviar la solicitud no modifica por sí solo la reserva. Si la nueva opción cuesta más, debes cubrir la diferencia informada antes de confirmar. Si cuesta menos, la diferencia queda como saldo a favor con la vigencia indicada en esta política, salvo que corresponda otra solución por un derecho obligatorio.",
            "Si no hay una fecha disponible que puedas aceptar, puedes solicitar el saldo comercial descrito a continuación. Para solicitudes fuera del plazo también se revisa esa alternativa, sin prometer el traslado inmediato a una fecha sin cupos."
          ]
        },
        {
          "id": "cancelaciones-creditos",
          "title": "6. Cancelación voluntaria, inasistencia y saldo a favor",
          "paragraphs": [
            "Si cancelas voluntariamente o no asistes, la alternativa comercial es un saldo a favor por el importe pagado del servicio no utilizado, sin devolución automática de dinero por esa sola causa. Puedes solicitar su registro al equipo incluso en caso de inasistencia. Esta regla no sustituye ni restringe el retracto, la reversión del pago, la garantía u otros derechos obligatorios que sean aplicables al caso.",
            "El saldo tiene vigencia de 90 días calendario contados desde la fecha originalmente reservada para el servicio, no desde la solicitud de cancelación ni desde una reprogramación posterior. Debes coordinar y realizar el nuevo servicio dentro de esa vigencia, con disponibilidad y confirmación escrita. El equipo debe indicar por escrito el valor y la fecha de vencimiento del saldo.",
            "El saldo se aplica al precio vigente del nuevo servicio: pagas cualquier diferencia superior y conservas el remanente si el precio es menor, con el mismo vencimiento original. No se convierte automáticamente en efectivo ni renueva su plazo por cambios sucesivos. Al terminar la vigencia concluye este beneficio comercial, sin afectar obligaciones legales pendientes ni derechos que deban reconocerse."
          ]
        },
        {
          "id": "cambios-varsana",
          "title": "7. Cancelación o cambio sustancial por Varsana",
          "paragraphs": [
            "Si Varsana cancela o modifica sustancialmente el servicio contratado, te informará por los datos de contacto disponibles. Podrás elegir entre una reprogramación equivalente que aceptes o la devolución correspondiente al servicio no prestado. No se impondrá un saldo a favor como única solución ni se considerará aceptada una alternativa por tu silencio.",
            "El clima y las condiciones del entorno pueden requerir ajustes por seguridad. No constituyen una exoneración general de responsabilidad ni eliminan los derechos que correspondan por un servicio no prestado o por un cambio sustancial. El equipo explicará el ajuste y las opciones aplicables a la reserva concreta."
          ]
        },
        {
          "id": "derechos-reembolsos",
          "title": "8. Derechos legales y gestión de devoluciones",
          "paragraphs": [
            "La procedencia del retracto, la reversión del pago, la garantía y otros mecanismos de protección depende del servicio, la operación y los supuestos legales. Puedes solicitar que tu caso se examine bajo el derecho que invocas y acudir a las autoridades competentes cuando corresponda. Esta política no limita los derechos obligatorios del consumidor.",
            "Las devoluciones se gestionan con el equipo. Se verifican la orden, el pago, el motivo y los datos estrictamente necesarios para devolver. El equipo te informará el procedimiento y los plazos aplicables al caso y al medio de pago, respetando los plazos legales."
          ]
        },
        {
          "id": "contacto-soportes",
          "title": "9. Solicitudes y soportes",
          "paragraphs": [
            "Escribe a contacto@varsana.com o comunícate al +57 3214538242 para cambios, saldos, conciliaciones o devoluciones. Indica el nombre de compra, referencia, fecha reservada, número de personas y la solución que solicitas. Conserva el resumen de compra, la confirmación y las comunicaciones del equipo.",
            "La sede de visita está en Km28 vía Silvania–Granada, Granada, Cundinamarca, Colombia. La atención de una solicitud no exige renunciar a reclamaciones ni entregar el documento de identidad como garantía. Si hay diferencias sobre lo contratado, solicita revisión con los soportes disponibles."
          ]
        },
        {
          "id": "aportes-voluntarios",
          "title": "10. Aportes voluntarios",
          "paragraphs": [
            "Los aportes voluntarios que se hacen desde la página «Invítanos un té» no son la compra de un servicio: no reservan cupos ni dan derecho a una contraprestación. Se pagan mediante Bold en pesos colombianos y se confirman cuando el servidor verifica el pago aprobado; la constancia se envía al correo indicado.",
            "La constancia que envía el sitio no es un certificado de donación para efectos tributarios. Si hiciste un aporte por error o por un monto equivocado, escribe a contacto@varsana.com con la referencia, la fecha y el importe; el equipo revisará la solicitud y gestionará la devolución que corresponda.",
            "Al reservar puedes sumar un aporte voluntario al mismo pago. Es opcional, aparece como una línea aparte en la confirmación y no cambia el precio ni las condiciones de la reserva. Si la reserva se reembolsa, ese aporte se devuelve en la misma proporción."
          ]
        }
      ]
    },
    {
      "slug": "politica-de-privacidad",
      "title": "Política de privacidad y tratamiento de datos",
      "summary": "Qué datos se usan para atenderte, gestionar servicios y operar el sitio; qué tecnologías intervienen y cómo ejercer tus derechos.",
      "sections": [
        {
          "id": "responsable-contacto",
          "title": "1. Identificación y canal de privacidad",
          "paragraphs": [
            "Esta política explica el tratamiento de los datos personales recibidos a través del sitio y los canales de atención de Varsana Eco Yoga Aldea. Para información sobre el responsable del tratamiento y para ejercer tus derechos, escribe a contacto@varsana.com.",
            "También puedes comunicarte al +57 3214538242. La sede de visita se encuentra en Km28 vía Silvania–Granada, Granada, Cundinamarca, Colombia."
          ]
        },
        {
          "id": "datos-recopilados",
          "title": "2. Datos que se reciben",
          "paragraphs": [
            "Los datos dependen del canal y del servicio solicitado. Entrega solo lo necesario y no incluyas datos de terceros sin una justificación y autorización que corresponda. El teléfono es opcional en la compra directa, aunque puede ser requerido para coordinar una postulación u otro servicio que lo indique."
          ],
          "items": [
            "Compra y reserva: nombre, correo electrónico, teléfono cuando se facilite, servicio, participantes, fechas, referencia de orden, importe y estado de pago.",
            "Contacto y chat: datos de contacto que compartas, contenido de mensajes y antecedentes necesarios para continuar la atención.",
            "Voluntariado: fechas, edad, país, idiomas, habilidades, experiencia, motivación y respuestas de postulación; redes sociales y enlaces son voluntarios. La información de salud es opcional y sensible.",
            "Operación técnica: registros de acceso, información del navegador y conexión, eventos de uso y datos necesarios para prevenir abuso, diagnosticar fallos y proteger el servicio."
          ]
        },
        {
          "id": "finalidades",
          "title": "3. Para qué se usan",
          "paragraphs": [
            "Se usan los datos para responder consultas, evaluar postulaciones, preparar cotizaciones, coordinar fechas y participantes, procesar y conciliar pagos, confirmar servicios, atender cambios y reclamaciones y cumplir obligaciones legales. Los registros técnicos ayudan a mantener la seguridad y conocer el funcionamiento del sitio.",
            "Los correos de confirmación y los mensajes necesarios para prestar el servicio son comunicaciones operativas, no una suscripción publicitaria. Las promociones requieren una elección opcional y separada cuando corresponda; comprar, visitar o escribir por chat no equivale por sí solo a autorizar publicidad ni uso promocional de tu imagen."
          ]
        },
        {
          "id": "autorizacion-datos-sensibles",
          "title": "4. Autorización, salud y menores",
          "paragraphs": [
            "El tratamiento requiere autorización previa, expresa e informada cuando sea exigible, u otra habilitación prevista por la ley. Leer esta política no otorga por sí mismo una autorización. Puedes consultar en la página de autorizaciones las finalidades de atención, reserva, salud, comunicaciones comerciales e imagen.",
            "Los datos de salud son sensibles: responder es facultativo y negarte a entregarlos no condiciona el acceso por ese dato. Si deseas solicitar un ajuste o advertir una necesidad de cuidado, comparte solo la información indispensable por el canal acordado y pide claridad sobre quién la recibirá y para qué. No envíes historias clínicas ni diagnósticos por chat abierto.",
            "El tratamiento de datos de menores debe respetar su interés superior, sus derechos y las autorizaciones que correspondan, incluida su participación según su madurez. El voluntariado actual se dirige a personas de 18 años o más. No se debe usar una autorización de una persona adulta como permiso general para cualquier uso de datos de menores."
          ]
        },
        {
          "id": "proveedores-destinatarios",
          "title": "5. Herramientas y destinatarios",
          "paragraphs": [
            "La operación utiliza Cloudflare para el sitio, la base de datos y archivos; Bold para el pago; Resend para correos transaccionales; y Opsroom para CRM, soporte y chat. También existen avisos operativos al equipo por Telegram. Estas herramientas intervienen según su función en la atención y prestación del servicio.",
            "Si utilizas el asistente, tus mensajes y el contexto necesario para responder pueden enviarse al proveedor de inteligencia artificial conectado al servicio. Evita compartir información sensible innecesaria con el asistente. Puedes solicitar atención por el correo oficial.",
            "Los proveedores pueden tratar información fuera de Colombia. Puedes consultar por el canal de privacidad qué proveedores intervienen en la atención de tu solicitud y cómo se trata tu información. También podrá comunicarse información cuando exista una obligación legal o un requerimiento válido de autoridad competente."
          ]
        },
        {
          "id": "cookies-almacenamiento",
          "title": "6. Cookies, almacenamiento local y contenido externo",
          "paragraphs": [
            "El sitio usa tecnologías con funciones distintas. Puedes gestionar el almacenamiento y los permisos desde tu navegador, aunque algunas preferencias o funciones pueden dejar de conservarse. La mera navegación no equivale por sí misma a autorizar todos los tratamientos de datos."
          ],
          "items": [
            "La cookie varsana_locale conserva la preferencia de idioma.",
            "sessionStorage se utiliza para el estado del anuncio durante la sesión.",
            "localStorage conserva el borrador de postulación al voluntariado sin el campo de salud. En un dispositivo compartido conviene borrar el borrador y los datos del sitio al terminar.",
            "El widget de chat puede conservar identificadores o estado de conversación en el navegador según su funcionamiento y configuración.",
            "Umami registra analítica de uso y eventos del sitio; los registros técnicos también se utilizan para seguridad y diagnóstico. No se afirma aquí que toda esta información sea anónima.",
            "Google Maps y YouTube, cuando se carga su contenido externo, pueden recibir información técnica y utilizar tecnologías propias sujetas a sus políticas."
          ]
        },
        {
          "id": "seguridad-pagos",
          "title": "7. Seguridad y datos de pago",
          "paragraphs": [
            "Se aplican medidas técnicas y organizativas para reducir riesgos de acceso no autorizado, pérdida o uso indebido. Ningún sistema permite garantizar seguridad absoluta. Evita compartir datos sensibles innecesarios en mensajes y avisa al canal de privacidad si detectas un uso indebido o un incidente relacionado con tus datos.",
            "Introduce los datos de tarjeta únicamente en la interfaz de pago de Bold. No se solicitan contraseñas, números completos de tarjeta ni códigos de seguridad en el chat, correo o WhatsApp. Para revisar una compra bastan inicialmente la referencia, el correo y los datos básicos de la operación; cualquier verificación adicional debe ser pertinente y proporcional."
          ]
        },
        {
          "id": "conservacion",
          "title": "8. Conservación y eliminación",
          "paragraphs": [
            "Los datos se conservan según la finalidad que justificó su obtención y las obligaciones legales, contables, de atención de reclamaciones y de defensa de derechos que resulten aplicables. Puedes consultar por el canal de privacidad los criterios de conservación y solicitar su eliminación cuando proceda.",
            "Puedes solicitar la supresión o revocar una autorización cuando proceda. Si debe conservarse parte de la información por una obligación legal o contractual válida, se te explicará el motivo y se limitará su tratamiento a lo necesario. Borrar el almacenamiento del navegador no elimina por sí solo una orden, postulación o conversación ya enviada a los sistemas de atención."
          ]
        },
        {
          "id": "derechos",
          "title": "9. Derechos de las personas titulares",
          "paragraphs": [
            "Conforme al régimen colombiano de protección de datos y cuando corresponda, puedes ejercer los siguientes derechos. No se exige aceptar publicidad ni renunciar a reclamaciones para ejercerlos."
          ],
          "items": [
            "Conocer, actualizar y rectificar tus datos personales.",
            "Solicitar prueba de la autorización, salvo las excepciones legales, e información sobre el uso dado a tus datos.",
            "Acceder gratuitamente a los datos personales que hayan sido objeto de tratamiento en los términos legales.",
            "Solicitar revocatoria de la autorización o supresión de datos cuando proceda, sin desconocer deberes válidos de conservación.",
            "Presentar consultas y reclamos ante el canal de privacidad y acudir a la Superintendencia de Industria y Comercio cuando corresponda y se cumplan los requisitos aplicables."
          ]
        },
        {
          "id": "solicitudes-actualizaciones",
          "title": "10. Cómo presentar una solicitud y consultar cambios",
          "paragraphs": [
            "Escribe a contacto@varsana.com con el asunto Privacidad o comunícate al +57 3214538242. Describe el derecho que deseas ejercer y los datos que permitan ubicar la relación, como el correo de compra o la referencia. La identidad y la representación se verificarán de forma proporcional; no envíes documentos de identidad completos sin que se haya explicado su necesidad y un canal adecuado.",
            "Las consultas y reclamos deben tramitarse dentro de los términos legales aplicables. La versión y fecha de esta política permiten identificar cambios. Una actualización no autoriza por sí sola una finalidad nueva ni sustituye la autorización adicional que pudiera requerirse. Solicita la información verificada del responsable y del tratamiento cuando la necesites."
          ]
        }
      ]
    },
    {
      "slug": "terminos-y-condiciones",
      "title": "Términos y condiciones",
      "summary": "Condiciones para consultar el sitio y contratar servicios de Varsana, con información previa, confirmación y vías de reclamación.",
      "sections": [
        {
          "id": "identificacion",
          "title": "1. Varsana y canales de atención",
          "paragraphs": [
            "El sitio presenta servicios bajo el nombre comercial Varsana Eco Yoga Aldea. Estos términos describen las condiciones de consulta del sitio y contratación de sus servicios. Para información sobre el prestador, los datos de contratación o la facturación, escribe a contacto@varsana.com.",
            "También puedes comunicarte al +57 3214538242. La sede de visita está en Km28 vía Silvania–Granada, Granada, Cundinamarca, Colombia."
          ]
        },
        {
          "id": "oferta-informacion",
          "title": "2. Información del servicio antes de contratar",
          "paragraphs": [
            "Cada ficha o cotización debe describir el servicio, fecha o duración, participantes, precio total en COP, inclusiones, exclusiones y condiciones particulares relevantes. Las imágenes y descripciones ayudan a conocer la experiencia, pero no sustituyen la información concreta de la oferta que aceptas. Consulta cualquier diferencia antes de pagar.",
            "El sitio distingue eventos y pasadías de compra directa de hospedaje y voluntariado coordinados con el equipo. La disponibilidad puede cambiar. Una consulta o formulario abierto no equivale a una promesa de cupo ni a una aceptación de la solicitud."
          ]
        },
        {
          "id": "contratacion",
          "title": "3. Proceso de compra y aceptación",
          "paragraphs": [
            "En eventos y pasadías de compra directa revisa fecha, cantidad de personas, tarifa y total antes de pagar el 100 % mediante Bold. La reserva se confirma cuando el servidor verifica el pago aprobado y se comunica la confirmación al correo registrado. No se exige captura por WhatsApp. Si hay débito sin confirmación, consulta antes de pagar nuevamente.",
            "En hospedaje y voluntariado se requiere revisión, cotización y aceptación por el equipo, con condiciones comunicadas por escrito. Postularte o pedir fechas no confirma una estancia. Las condiciones que deban aceptarse se deben presentar antes de contratar; visitar el sitio o leer estas páginas no constituye por sí solo consentimiento contractual ni autorización para cualquier tratamiento de datos."
          ]
        },
        {
          "id": "participantes",
          "title": "4. Participantes, menores y voluntariado",
          "paragraphs": [
            "Proporciona datos de contacto correctos y verifica que la reserva refleje a todas las personas asistentes. Los cupos son por persona y las tarifas de pareja o grupo se interpretan según la ficha. Quien organiza una visita grupal debe comunicar las condiciones a sus integrantes sin atribuirse una representación que no tenga.",
            "Las visitas de menores requieren acompañamiento de una persona adulta responsable y los documentos y autorizaciones aplicables a la situación. No se establece aquí una exigencia universal de autorización notarial de ambos padres. El programa actual de voluntariado es para personas de 18 años o más; sus tareas, aporte, convivencia y alcance deben aclararse antes de aceptar la estancia."
          ]
        },
        {
          "id": "pagos-cambios",
          "title": "5. Pagos, cambios y devoluciones",
          "paragraphs": [
            "La política de pagos y reservaciones desarrolla la conciliación, los cambios y los saldos. Como condición comercial para nuevas compras, las solicitudes de cambio requieren al menos 3 días calendario para reservas de hasta 10 personas y 15 días calendario para grupos mayores, siempre con disponibilidad y confirmación escrita.",
            "El saldo comercial por cancelación voluntaria o inasistencia tiene una vigencia de 90 días calendario desde la fecha originalmente reservada y no supone devolución automática. No limita el retracto, la reversión, la garantía ni otros derechos obligatorios que procedan. Si Varsana cancela o cambia sustancialmente el servicio, podrás elegir reprogramación equivalente o devolución del servicio no prestado; no se impondrá únicamente un crédito.",
            "Las devoluciones se gestionan manualmente por el equipo, no automáticamente en la web. Las condiciones nuevas no alteran retroactivamente compras previas. Guarda tu confirmación y la versión de las condiciones informadas al comprar."
          ]
        },
        {
          "id": "convivencia-seguridad",
          "title": "6. Convivencia, salud y entorno natural",
          "paragraphs": [
            "Durante la visita se aplican las normas de convivencia y las instrucciones razonables de seguridad. La alimentación es vegetariana, sin carnes, pescado ni huevos; avisa sobre alergias sin asumir que existe garantía de ausencia de trazas. No se permite consumo de alcohol, drogas o tabaco en el espacio.",
            "Las actividades de yoga y bienestar no sustituyen atención médica ni garantizan resultados terapéuticos. Puedes preguntar por la actividad, expresar tus límites y detener tu participación si lo necesitas. Informar los riesgos del entorno y respetar decisiones de seguridad no implica una renuncia general a reclamar ni exonera negligencia o incumplimiento.",
            "El hospedaje no admite mascotas. Para otros servicios consulta previamente; el acceso de animales de asistencia se trata conforme a la normativa aplicable. El ingreso al hospedaje es desde las 15:00 y la salida debe realizarse antes de las 13:00."
          ]
        },
        {
          "id": "uso-sitio-contenidos",
          "title": "7. Uso del sitio y contenido informativo",
          "paragraphs": [
            "Utiliza el sitio sin suplantar identidades, intentar acceder a datos ajenos, interferir con los sistemas o enviar contenido ilícito. No introduzcas números completos de tarjetas, códigos de seguridad ni contraseñas en formularios de contacto o chat. Utiliza la interfaz de Bold para el pago.",
            "Los textos, fotografías, diseños y demás contenidos pueden estar protegidos por derechos de propiedad intelectual. Su consulta no concede una licencia general para explotarlos; solicita permiso cuando corresponda, respetando los usos permitidos por la ley. Los mapas, videos, pagos y enlaces externos se rigen también por las condiciones de sus respectivos proveedores, sin eliminar las obligaciones propias del prestador del servicio contratado."
          ]
        },
        {
          "id": "chat-datos-disponibilidad",
          "title": "8. Asistente, datos personales y disponibilidad técnica",
          "paragraphs": [
            "El chat puede usar inteligencia artificial y puede cometer errores. Para confirmar una reserva, una devolución o una condición particular, utiliza la confirmación del sistema o del equipo según el servicio. Una respuesta informativa del asistente no acredita por sí sola pago aprobado ni disponibilidad garantizada. Si detectas una contradicción con una oferta aceptada, solicita revisión sin que ello elimine tus derechos.",
            "La política de privacidad describe el tratamiento de datos y las herramientas utilizadas. Leer la página de autorizaciones no otorga consentimiento. Las interrupciones técnicas no eliminan las obligaciones de servicios ya contratados ni permiten desconocer pagos recibidos. Si un error afecta tu compra, conserva la referencia y consulta al equipo."
          ]
        },
        {
          "id": "reclamaciones-vigencia",
          "title": "9. Reclamaciones, ley aplicable y versiones",
          "paragraphs": [
            "Para aclaraciones o reclamos escribe a contacto@varsana.com o comunícate al +57 3214538242 indicando el servicio, referencia, hechos y solución solicitada. Se revisará el caso con sus soportes y bajo la normativa colombiana aplicable, incluidas las reglas de protección al consumidor y de datos personales cuando correspondan.",
            "Estos términos no imponen una renuncia a acudir a la Superintendencia de Industria y Comercio u otras autoridades competentes, ni una limitación general de responsabilidad. Los cambios se identificarán por versión y fecha y regirán hacia adelante; no sustituyen las condiciones de una compra anterior ni crean una aceptación por silencio. Si una disposición resulta inaplicable, no se interpretará para reducir derechos obligatorios."
          ]
        }
      ]
    },
    {
      "slug": "normas-de-visita",
      "title": "Normas de visita y convivencia",
      "summary": "Acuerdos prácticos para cuidar a las personas, el espacio y el entorno durante visitas, actividades, hospedaje y voluntariado.",
      "sections": [
        {
          "id": "preparar-visita",
          "title": "1. Prepara tu visita",
          "paragraphs": [
            "Confirma fecha, servicio y participantes antes de desplazarte a Varsana Eco Yoga Aldea, en Km28 vía Silvania–Granada, Granada, Cundinamarca, Colombia. Revisa el punto de encuentro y las indicaciones de tu actividad. Una solicitud enviada no equivale a una reserva confirmada.",
            "Lleva ropa y calzado adecuados para el entorno y consulta los elementos específicos de la actividad. Si necesitas un ajuste de accesibilidad o información para decidir tu participación, escríbenos a contacto@varsana.com o al +57 3214538242 antes de la visita para revisar las opciones reales."
          ]
        },
        {
          "id": "respeto-convivencia",
          "title": "2. Respeto, tranquilidad y espacios compartidos",
          "paragraphs": [
            "Trata con respeto a visitantes, residentes, voluntariado y equipo. No se admiten acoso, discriminación, amenazas ni violencia. Respeta la intimidad y las prácticas de la comunidad sin imponer creencias a otras personas.",
            "Cuida el volumen de conversaciones y dispositivos y sigue las indicaciones para descansar y usar espacios compartidos. Mantén limpios los lugares que utilices, devuelve los elementos prestados y consulta antes de entrar en áreas privadas, de trabajo o reservadas para una actividad."
          ]
        },
        {
          "id": "alimentacion-sustancias",
          "title": "3. Alimentación y espacio libre de sustancias",
          "paragraphs": [
            "La alimentación del espacio es vegetariana, sin carnes, pescado ni huevos. Respeta esta orientación al introducir o consumir alimentos y consulta con el equipo cualquier necesidad particular antes de la visita.",
            "Avisa con anticipación sobre alergias o restricciones relevantes para valorar opciones. No se garantiza una cocina libre de trazas ni se debe asumir que todas las preparaciones son aptas para una alergia concreta. Comparte solo los datos de salud indispensables y por un canal acordado.",
            "No se permite consumir alcohol, drogas ni tabaco en el espacio. Si utilizas medicación prescrita, esta norma no sustituye tu tratamiento; consulta cómo conservarla y atender tus necesidades de forma segura sin compartir información clínica innecesaria."
          ]
        },
        {
          "id": "naturaleza-seguridad",
          "title": "4. Naturaleza, recorridos y seguridad",
          "paragraphs": [
            "Permanece en senderos y áreas habilitadas, cuida la flora y la fauna y no dejes residuos. No enciendas fuego ni manipules herramientas, instalaciones o equipos sin autorización e indicaciones. Usa el agua y la energía de manera responsable.",
            "El terreno y el clima pueden cambiar las condiciones de una actividad. Sigue las instrucciones razonables de seguridad y avisa si detectas un riesgo o necesitas ayuda. El equipo puede ajustar o suspender una actividad por seguridad, explicando las alternativas que correspondan.",
            "Reconocer riesgos naturales no supone aceptar cualquier daño ni renunciar a reclamar. El clima no constituye una exoneración general de negligencia o incumplimiento; los cambios sustanciales y servicios no prestados se revisan según la política de pagos y los derechos aplicables."
          ]
        },
        {
          "id": "yoga-bienestar",
          "title": "5. Yoga, bienestar y decisión informada",
          "paragraphs": [
            "Pregunta por el contenido, la intensidad y las condiciones de cada práctica antes de participar. Escucha tus límites, informa al facilitador sobre el ajuste que necesitas y detente si sientes malestar. Si tienes dudas médicas sobre una actividad, consulta con un profesional de salud.",
            "El yoga y las experiencias de bienestar no reemplazan diagnóstico, tratamiento ni atención de urgencias, y no se garantizan resultados médicos. Participar no implica una renuncia general a tus derechos ni una autorización para usar datos de salud o imágenes. Puedes decidir no realizar una práctica; las consecuencias sobre una reserva se revisan según las condiciones contratadas y la ley."
          ]
        },
        {
          "id": "menores-voluntariado",
          "title": "6. Menores y participantes del voluntariado",
          "paragraphs": [
            "Las personas menores de edad deben estar acompañadas por una persona adulta responsable, con supervisión apropiada al lugar y a la actividad. Consulta los documentos y autorizaciones aplicables a tu situación; no se exige de manera universal una autorización notarial de ambos padres.",
            "El voluntariado actual es para mayores de edad, desde los 18 años. La postulación debe ser aceptada por el equipo antes del viaje. Las tareas, convivencia, aporte y condiciones de la estancia se acuerdan previamente; no asumas una plaza o una tarea por haber completado el formulario."
          ]
        },
        {
          "id": "hospedaje-animales",
          "title": "7. Hospedaje y animales",
          "paragraphs": [
            "En hospedaje, el ingreso es desde las 15:00 y la salida debe realizarse antes de las 13:00. Coordina con el equipo cualquier necesidad distinta antes de tu llegada; una solicitud de excepción no equivale a aprobación. Cuida la habitación, la ropa de cama y los espacios compartidos e informa de inmediato los desperfectos.",
            "El hospedaje no admite mascotas. En otros servicios consulta previamente si puedes asistir con una mascota y bajo qué condiciones. El acceso de animales de asistencia se atenderá conforme a la normativa aplicable y no se confunde con una autorización general para mascotas."
          ]
        },
        {
          "id": "privacidad-pertenencias",
          "title": "8. Fotografías, pertenencias y documentos",
          "paragraphs": [
            "Pide permiso antes de fotografiar, grabar o publicar contenido en el que otras personas sean identificables, especialmente menores. Respeta una negativa y los espacios de intimidad. La visita no autoriza por sí misma a Varsana ni a terceros a utilizar tu imagen o voz para publicidad.",
            "Cuida tus pertenencias y comunica cualquier pérdida o incidente al equipo. Esta recomendación no constituye una exclusión general de responsabilidad por bienes. Los documentos de identidad no deben retenerse como garantía; cualquier verificación necesaria debe tener una finalidad legítima y un tratamiento proporcional de los datos."
          ]
        },
        {
          "id": "incidentes-medidas",
          "title": "9. Dudas, incidentes y medidas de convivencia",
          "paragraphs": [
            "Si ocurre un incidente, avisa al equipo presente y solicita ayuda adecuada a la urgencia. Para consultas y seguimiento utiliza contacto@varsana.com o el +57 3214538242. Este canal de contacto no se presenta como una línea de emergencias médicas ni sustituye los servicios públicos de emergencia.",
            "Ante una conducta que ponga en riesgo a personas o al lugar, el equipo puede pedir que se detenga y adoptar medidas proporcionadas de protección, incluida la interrupción de la participación cuando sea necesaria. Deben explicarse los motivos y revisarse los efectos contractuales y los derechos aplicables; estas normas no autorizan multas arbitrarias, retención de documentos ni pérdida automática de todo derecho a reclamar."
          ]
        }
      ]
    },
    {
      "slug": "autorizaciones",
      "title": "Autorizaciones de datos, comunicaciones e imagen",
      "summary": "Información sobre tus decisiones de tratamiento de datos, comunicaciones comerciales, salud e imagen, y cómo ejercer tus derechos.",
      "sections": [
        {
          "id": "alcance-modelos",
          "title": "1. Tus decisiones sobre tus datos",
          "paragraphs": [
            "Aquí se explican las finalidades para las que pueden utilizarse tus datos y las decisiones que puedes tomar. Leer esta página, navegar, visitar Varsana o pagar no registra ni otorga por sí mismo una autorización.",
            "Para consultar cómo se utilizan tus datos o gestionar una autorización, escribe a contacto@varsana.com. La política de privacidad describe los datos, las herramientas utilizadas y tus derechos."
          ]
        },
        {
          "id": "datos-contacto",
          "title": "2. Atención de consultas",
          "paragraphs": [
            "Cuando solicitas atención, tu nombre, datos de contacto y el contenido de la consulta se utilizan para responderla y continuar su seguimiento. El tratamiento debe contar con autorización cuando sea exigible u otra habilitación legal.",
            "Solicitar atención no te suscribe a promociones. Si prefieres no usar el asistente con inteligencia artificial, puedes escribir al correo oficial. No compartas información sensible innecesaria por chat."
          ]
        },
        {
          "id": "datos-compra",
          "title": "3. Compras y reservas",
          "paragraphs": [
            "Los datos de identificación y contacto, el servicio, las fechas, los participantes y los soportes de la operación se utilizan para gestionar la compra, verificar el pago, confirmar la reserva y atender cambios o reclamaciones.",
            "Los datos opcionales se distinguen de los necesarios para la operación. El teléfono es opcional en la compra directa. Los datos de tarjeta se introducen en Bold; no se solicitan por chat ni por correo. Comprar no autoriza publicidad ni uso de imagen."
          ]
        },
        {
          "id": "datos-voluntariado",
          "title": "4. Postulación al voluntariado",
          "paragraphs": [
            "Los datos de la postulación permiten evaluar la solicitud y coordinar una posible estancia: contacto, edad, país, idiomas, fechas, habilidades, experiencia y motivación. La postulación no confirma una reserva y el programa actual requiere al menos 18 años.",
            "Los enlaces y redes sociales que decidas aportar son voluntarios. La información de salud, las comunicaciones comerciales y el uso de imagen corresponden a decisiones separadas."
          ]
        },
        {
          "id": "datos-salud",
          "title": "5. Datos sensibles de salud",
          "paragraphs": [
            "La información de salud es sensible y responder es facultativo. Si decides facilitarla para solicitar un ajuste o una necesidad de cuidado, comparte solo lo indispensable y pide claridad sobre su finalidad, destinatarios y conservación.",
            "Negarte a facilitar ese dato no condiciona el acceso por ese dato. Los requisitos objetivos de seguridad de una actividad deben explicarse de forma proporcional, sin convertir la autorización en una renuncia a tus derechos."
          ]
        },
        {
          "id": "comunicaciones-comerciales",
          "title": "6. Comunicaciones comerciales opcionales",
          "paragraphs": [
            "Recibir novedades o promociones es una decisión voluntaria y separada de la compra, la consulta o la postulación. La elección debe indicar los canales que aceptas y no estar premarcada.",
            "Puedes rechazar las promociones o solicitar el retiro de esa autorización sin afectar la atención o un servicio contratado. Los correos de confirmación y los mensajes necesarios para prestar el servicio son comunicaciones operativas, no una suscripción comercial."
          ]
        },
        {
          "id": "imagen-voz",
          "title": "7. Uso opcional de imagen y voz",
          "paragraphs": [
            "El uso promocional de tu imagen o voz requiere una autorización específica cuando corresponda. Antes de decidir, deben informarte la actividad, la finalidad, los medios de publicación, el alcance y la duración.",
            "Puedes rechazar ese uso sin perder el acceso al servicio por esa negativa. Comprar, aparecer en una fotografía de grupo o asistir a un evento no sustituye una autorización individual válida. Puedes solicitar información sobre un uso concreto o el cese de usos futuros cuando proceda."
          ]
        },
        {
          "id": "menores",
          "title": "8. Datos e imagen de menores",
          "paragraphs": [
            "El tratamiento de datos y el uso de la imagen de una persona menor deben respetar su interés superior, sus derechos, la representación y las autorizaciones aplicables, incluida su participación según edad y madurez.",
            "Las decisiones de publicidad e imagen se separan de los datos indispensables para organizar la visita. La autorización de una persona adulta no elimina los derechos propios del menor."
          ]
        },
        {
          "id": "registro-elecciones",
          "title": "9. Consulta de una autorización",
          "paragraphs": [
            "Puedes solicitar información sobre las finalidades autorizadas y la prueba de tu autorización cuando corresponda. Deben diferenciarse la gestión del servicio, los datos sensibles, las promociones y el uso de imagen.",
            "Esta página es informativa y no es un formulario de autorización. No se registra una elección por leerla ni por continuar navegando."
          ]
        },
        {
          "id": "derechos-contacto",
          "title": "10. Retiro de autorizaciones y contacto",
          "paragraphs": [
            "Para consultar, corregir o solicitar el retiro de una autorización o la supresión de datos cuando proceda, escribe a contacto@varsana.com o comunícate al +57 3214538242. Indica la finalidad y el canal relacionados con tu solicitud.",
            "El retiro de una autorización opcional no afecta una compra o servicio contratado. Las obligaciones legales o contractuales válidas de conservación se revisan según el caso; la política de privacidad explica cómo ejercer tus derechos."
          ]
        }
      ]
    }
  ],
  "en": [
    {
      "slug": "politica-de-pagos-y-reservaciones",
      "title": "Payment and reservation policy",
      "summary": "How to purchase, confirm a booking, request changes and use credit, without limiting mandatory consumer rights.",
      "sections": [
        {
          "id": "alcance-vigencia",
          "title": "1. Scope and applicable conditions",
          "paragraphs": [
            "This policy covers services offered under the trading name Varsana Eco Yoga Aldea. The service listing and confirmation specify the date, participants, inclusions and price. For enquiries about the provider or billing, email contacto@varsana.com.",
            "These conditions apply to purchases made from the publication of this version onward. They do not replace the conditions of earlier purchases retroactively. Earlier purchases will be reviewed under the agreed conditions and applicable law; the 90-day commercial credit period described here does not reduce an existing right or benefit."
          ]
        },
        {
          "id": "precios-cupos",
          "title": "2. Total price, participants and availability",
          "paragraphs": [
            "Prices are stated in Colombian pesos, COP. Before paying, you must be able to review the total, included items and any applicable charges. Ask before proceeding if an inclusion, exclusion or rate is unclear; you should not accept additional charges that were not disclosed and are not due under the law.",
            "Places are counted per person. A couple or group rate applies according to the number of participants and the listing’s conditions; its name does not turn a single place into two admissions. The total and selected number of attendees must match the purchase summary.",
            "Opening a form, checking availability or starting payment does not guarantee a confirmed place. Pending orders may expire internally and release availability if the purchase is not completed."
          ]
        },
        {
          "id": "pago-confirmacion",
          "title": "3. Direct purchases and payment confirmation",
          "paragraphs": [
            "Events and day visits enabled for direct purchase require 100% payment through Bold. Booking confirmation depends on the server verifying an approved payment; the system sends confirmation to the email address provided. A return screen, bank debit or screenshot alone does not replace that verification. You do not need to send a WhatsApp screenshot to confirm a correctly approved purchase.",
            "If you see a debit but have no confirmation, do not pay again before contacting the team. Check your spam folder and provide the order reference, date, amount and purchase email to contacto@varsana.com or +57 3214538242. Do not send full card numbers, security codes or passwords.",
            "A payment requiring manual review, for example after an order expires, must be reconciled by the team before the service is confirmed. If the service cannot be provided, the appropriate resolution and refund will be arranged; a debit does not justify promising an unavailable place."
          ]
        },
        {
          "id": "reservas-asistidas",
          "title": "4. Accommodation, volunteering and groups",
          "paragraphs": [
            "Accommodation and volunteering require a quotation or review and acceptance by the team. An inquiry, requested dates or volunteer application is not a confirmed booking. The team must communicate availability, financial conditions, included services and the confirmation process in writing before you accept the proposal.",
            "For groups of more than 10 people, coordinate directly with the team. Splitting one group booking into several orders does not change the total number of participants for change-request deadlines. Any specific condition must be disclosed and accepted before booking and cannot override mandatory rights."
          ]
        },
        {
          "id": "cambios-fecha",
          "title": "5. Changes requested by the purchaser",
          "paragraphs": [
            "Request changes through the official contact channel, identifying your booking and preferred new date. For individual bookings or bookings of up to 10 people, the request must be received at least 3 calendar days before the booked date. For groups of more than 10 people, at least 15 calendar days are required. The date the request is received and the service date are compared using the Colombian calendar.",
            "Every change is subject to availability and written confirmation by the team; sending a request does not itself change the booking. If the new option costs more, you must pay the disclosed difference before confirmation. If it costs less, the difference remains as credit with the validity stated in this policy, unless a mandatory right requires another resolution.",
            "If no available date is suitable, you may request the commercial credit described below. This option is also reviewed for late requests, without promising an immediate move to a fully booked date."
          ]
        },
        {
          "id": "cancelaciones-creditos",
          "title": "6. Voluntary cancellation, no-shows and credit",
          "paragraphs": [
            "If you cancel voluntarily or do not attend, the commercial alternative is credit for the amount paid for the unused service, without an automatic cash refund solely for that reason. You may ask the team to record the credit even after a no-show. This rule does not replace or restrict any applicable mandatory rights of withdrawal, payment reversal, statutory guarantee or other legal rights.",
            "Credit is valid for 90 calendar days from the originally booked service date, not from the cancellation request or a later rescheduling. You must arrange and take the replacement service within that period, subject to availability and written confirmation. The team must state the credit amount and expiry date in writing.",
            "Credit is applied to the current price of the replacement service: you pay any higher difference and retain any remainder if the price is lower, with the same original expiry date. Credit is not automatically converted into cash and successive changes do not restart its validity. This commercial benefit ends when its validity expires, without affecting outstanding legal obligations or rights that must be recognized."
          ]
        },
        {
          "id": "cambios-varsana",
          "title": "7. Cancellation or substantial change by Varsana",
          "paragraphs": [
            "If Varsana cancels or substantially changes the booked service, you will be informed using the available contact details. You may choose an equivalent rescheduling that you accept or the corresponding refund for the service not provided. Credit will not be imposed as the only remedy, and silence will not be treated as acceptance of an alternative.",
            "Weather and environmental conditions may require safety adjustments. They do not provide a general exemption from liability or remove rights relating to an unprovided service or a substantial change. The team will explain the adjustment and the options applicable to your booking."
          ]
        },
        {
          "id": "derechos-reembolsos",
          "title": "8. Legal rights and refund handling",
          "paragraphs": [
            "The availability of withdrawal, payment reversal, warranty and other consumer protection mechanisms depends on the service, transaction and applicable legal grounds. You may ask for your case to be assessed under the right you invoke and contact the competent authorities where appropriate. This policy does not limit mandatory consumer rights.",
            "Refunds are handled by the team. The order, payment, reason and information strictly necessary to make the refund are checked. The team will explain the procedure and timelines applicable to your case and payment method, respecting legal deadlines."
          ]
        },
        {
          "id": "contacto-soportes",
          "title": "9. Requests and supporting records",
          "paragraphs": [
            "Write to contacto@varsana.com or contact +57 3214538242 for changes, credit, payment reconciliation or refunds. Provide the purchaser’s name, reference, booked date, number of participants and requested resolution. Keep the purchase summary, confirmation and communications from the team.",
            "The visitor location is Km28 vía Silvania–Granada, Granada, Cundinamarca, Colombia. Handling a request does not require waiving claims or leaving an identity document as security. If there is a disagreement about the purchase, request a review using the available records."
          ]
        },
        {
          "id": "aportes-voluntarios",
          "title": "10. Voluntary contributions",
          "paragraphs": [
            "Voluntary contributions made from the “Treat us to a tea” page are not the purchase of a service: they do not reserve places or entitle you to anything in return. They are paid through Bold in Colombian pesos and are confirmed when the server verifies the approved payment; the receipt is sent to the email address provided.",
            "The receipt sent by the site is not a donation certificate for tax purposes. If you made a contribution by mistake or for the wrong amount, write to contacto@varsana.com with the reference, date and amount; the team will review the request and handle the refund that applies.",
            "When booking you may add a voluntary contribution to the same payment. It is optional, appears as a separate line in the confirmation and does not change the price or the terms of the booking. If the booking is refunded, that contribution is returned in the same proportion."
          ]
        }
      ]
    },
    {
      "slug": "politica-de-privacidad",
      "title": "Privacy and personal data policy",
      "summary": "What information is used to assist you, manage services and operate the website; which technologies are involved and how to exercise your rights.",
      "sections": [
        {
          "id": "responsable-contacto",
          "title": "1. Identification and privacy contact",
          "paragraphs": [
            "This policy explains the processing of personal data received through the website and support channels of Varsana Eco Yoga Aldea. For information about the data controller and to exercise your rights, email contacto@varsana.com.",
            "You can also contact +57 3214538242. The visitor site is at Km28 on the Silvania–Granada road, Granada, Cundinamarca, Colombia."
          ]
        },
        {
          "id": "datos-recopilados",
          "title": "2. Information received",
          "paragraphs": [
            "The information depends on the channel and requested service. Provide only what is necessary and do not include third-party information without an appropriate justification and authorization. A phone number is optional for direct purchases, although it may be required to coordinate an application or another service that specifies this requirement."
          ],
          "items": [
            "Purchases and bookings: name, email, phone number if provided, service, participants, dates, order reference, amount and payment status.",
            "Contact and chat: contact details you share, message contents and background needed to continue assisting you.",
            "Volunteering: dates, age, country, languages, skills, experience, motivation and application answers; social media accounts and links are voluntary. Health information is optional and sensitive.",
            "Technical operation: access logs, browser and connection information, usage events and information needed to prevent abuse, diagnose faults and protect the service."
          ]
        },
        {
          "id": "finalidades",
          "title": "3. Purposes of use",
          "paragraphs": [
            "Information is used to answer inquiries, assess applications, prepare quotations, coordinate dates and participants, process and reconcile payments, confirm services, handle changes and complaints and meet legal obligations. Technical records help maintain security and understand website performance.",
            "Confirmation emails and messages needed to deliver a service are operational communications, not a marketing subscription. Promotions require a separate optional choice where applicable; buying, visiting or chatting does not by itself authorize advertising or promotional use of your image."
          ]
        },
        {
          "id": "autorizacion-datos-sensibles",
          "title": "4. Authorization, health information and minors",
          "paragraphs": [
            "Processing requires prior, express and informed authorization when required, or another legal basis. Reading this policy does not itself grant authorization. The authorizations page explains the purposes of support, bookings, health information, marketing and image use.",
            "Health information is sensitive: responding is optional and refusing to supply it does not condition access on that information. If you want to request an adjustment or flag a care need, share only essential information through an agreed channel and ask who will receive it and why. Do not send medical records or diagnoses through an open chat.",
            "Processing minors’ information must respect their best interests, rights and required authorizations, including their participation according to maturity. The current volunteering program is for people aged 18 or over. An adult’s authorization must not be used as blanket permission for any use of a minor’s information."
          ]
        },
        {
          "id": "proveedores-destinatarios",
          "title": "5. Tools and recipients",
          "paragraphs": [
            "Operations use Cloudflare for the website, database and files; Bold for payments; Resend for transactional emails; and Opsroom for CRM, support and chat. Operational notifications are also sent to the team through Telegram. These tools support their respective functions in customer care and service delivery.",
            "If you use the assistant, your messages and the context needed to respond may be sent to the artificial intelligence provider connected to the service. Avoid sharing unnecessary sensitive information with the assistant. You can request assistance through the official email address.",
            "Providers may process information outside Colombia. You can use the privacy contact channel to ask which providers are involved in handling your request and how your information is processed. Information may also be disclosed where required by law or by a valid request from a competent authority."
          ]
        },
        {
          "id": "cookies-almacenamiento",
          "title": "6. Cookies, browser storage and external content",
          "paragraphs": [
            "The website uses technologies for different functions. You can manage storage and permissions through your browser, although some preferences or functions may no longer persist. Browsing alone does not itself authorize every type of personal data processing."
          ],
          "items": [
            "The varsana_locale cookie stores your language preference.",
            "sessionStorage is used for the announcement state during the session.",
            "localStorage stores the volunteer application draft without the health field. On a shared device, you should clear the draft and website data when finished.",
            "The chat widget may retain identifiers or conversation state in the browser according to its operation and configuration.",
            "Umami records usage analytics and website events; technical logs are also used for security and diagnostics. No claim is made here that all this information is anonymous.",
            "Google Maps and YouTube may receive technical information and use their own technologies under their policies when their external content is loaded."
          ]
        },
        {
          "id": "seguridad-pagos",
          "title": "7. Security and payment information",
          "paragraphs": [
            "Technical and organizational measures are applied to reduce risks of unauthorized access, loss or misuse. No system can guarantee absolute security. Avoid sharing unnecessary sensitive information in messages and notify the privacy contact if you detect misuse or an incident involving your information.",
            "Enter card details only in Bold’s payment interface. Passwords, full card numbers and security codes are not requested through chat, email or WhatsApp. An order reference, email and basic transaction details are initially sufficient to investigate a purchase; any additional verification must be relevant and proportionate."
          ]
        },
        {
          "id": "conservacion",
          "title": "8. Retention and deletion",
          "paragraphs": [
            "Data is retained according to the purpose for which it was obtained and applicable legal, accounting, complaint-handling and legal defence obligations. You can contact the privacy channel to ask about retention criteria and request deletion where appropriate.",
            "You may request deletion or withdraw authorization where applicable. If some information must be retained under a valid legal or contractual obligation, the reason will be explained and processing limited to what is necessary. Clearing browser storage does not by itself delete an order, application or conversation already sent to support systems."
          ]
        },
        {
          "id": "derechos",
          "title": "9. Your rights as a data subject",
          "paragraphs": [
            "Under Colombia’s data protection framework and where applicable, you may exercise the following rights. You do not have to accept advertising or waive claims to exercise them."
          ],
          "items": [
            "Know, update and correct your personal information.",
            "Request proof of authorization, except where the law provides otherwise, and information about how your data has been used.",
            "Access personal information that has been processed free of charge under the legal conditions.",
            "Request withdrawal of authorization or deletion where applicable, subject to valid retention duties.",
            "Submit inquiries and complaints to the privacy contact and approach the Superintendencia de Industria y Comercio where appropriate and when applicable requirements have been met."
          ]
        },
        {
          "id": "solicitudes-actualizaciones",
          "title": "10. Requests and policy updates",
          "paragraphs": [
            "Email contacto@varsana.com with the subject Privacy or contact +57 3214538242. Describe the right you want to exercise and information that helps locate your records, such as the purchase email or reference. Identity and representation will be verified proportionately; do not send complete identity documents before their necessity and a suitable channel have been explained.",
            "Inquiries and complaints must be handled within applicable legal time limits. The version and date of this policy identify changes. An update does not itself authorize a new purpose or replace any additional authorization that may be required. Request verified information about the controller and processing whenever you need it."
          ]
        }
      ]
    },
    {
      "slug": "terminos-y-condiciones",
      "title": "Terms and conditions",
      "summary": "Conditions for using the website and booking Varsana services, including prior information, confirmation and complaint channels.",
      "sections": [
        {
          "id": "identificacion",
          "title": "1. Varsana and contact channels",
          "paragraphs": [
            "The website presents services under the trading name Varsana Eco Yoga Aldea. These terms describe the conditions for using the website and booking its services. For information about the provider, contracting details or billing, email contacto@varsana.com.",
            "You can also contact +57 3214538242. The visitor site is at Km28 on the Silvania–Granada road, Granada, Cundinamarca, Colombia."
          ]
        },
        {
          "id": "oferta-informacion",
          "title": "2. Service information before booking",
          "paragraphs": [
            "Each listing or quotation must describe the service, date or duration, participants, total price in COP, inclusions, exclusions and relevant specific conditions. Images and descriptions help explain the experience but do not replace the precise information in the offer you accept. Ask about any discrepancy before paying.",
            "The website distinguishes direct-purchase events and day visits from accommodation and volunteering coordinated with the team. Availability may change. An inquiry or open form is not a promise of a place or acceptance of a request."
          ]
        },
        {
          "id": "contratacion",
          "title": "3. Purchase process and acceptance",
          "paragraphs": [
            "For direct-purchase events and day visits, check the date, number of people, rate and total before making 100% payment through Bold. The booking is confirmed when the server verifies an approved payment and confirmation is communicated to the registered email address. A WhatsApp screenshot is not required. If you are debited without confirmation, contact the team before paying again.",
            "Accommodation and volunteering require team review, quotation and acceptance, with conditions communicated in writing. Applying or requesting dates does not confirm a stay. Conditions requiring acceptance must be presented before booking; visiting the website or reading these pages does not by itself constitute contractual consent or authorization for any data processing."
          ]
        },
        {
          "id": "participantes",
          "title": "4. Participants, minors and volunteering",
          "paragraphs": [
            "Provide accurate contact details and check that the booking includes all attendees. Places are per person and couple or group rates are interpreted according to the listing. A group organizer must communicate the conditions to participants without claiming authority to represent them that they do not have.",
            "Visits by minors require an accompanying responsible adult and documents and authorizations applicable to the situation. No universal requirement for notarized authorization from both parents is established here. The current volunteering program is for people aged 18 or over; tasks, contributions, shared living and the scope of the arrangement must be clarified before the stay is accepted."
          ]
        },
        {
          "id": "pagos-cambios",
          "title": "5. Payments, changes and refunds",
          "paragraphs": [
            "The payment and reservation policy explains reconciliation, changes and credit. As a commercial condition for new purchases, change requests require at least 3 calendar days for bookings of up to 10 people and 15 calendar days for larger groups, always subject to availability and written confirmation.",
            "Commercial credit for voluntary cancellation or a no-show is valid for 90 calendar days from the originally booked date and does not mean an automatic refund. It does not limit applicable mandatory rights of withdrawal, payment reversal, statutory guarantee or other rights. If Varsana cancels or substantially changes the service, you may choose equivalent rescheduling or a refund for the service not provided; credit will not be imposed as the only option.",
            "Refunds are handled manually by the team, not automatically on the website. New conditions do not retroactively alter earlier purchases. Keep your confirmation and the version of the conditions disclosed when you purchased."
          ]
        },
        {
          "id": "convivencia-seguridad",
          "title": "6. Shared living, health and the natural setting",
          "paragraphs": [
            "Visitor rules and reasonable safety instructions apply during your visit. Food is vegetarian, without meat, fish or eggs; disclose allergies without assuming a guarantee of no traces. Alcohol, drugs and tobacco may not be consumed on the premises.",
            "Yoga and wellbeing activities do not replace medical care or guarantee therapeutic outcomes. You may ask about an activity, state your limits and stop participating if needed. Explaining environmental risks and respecting safety decisions does not imply a general waiver of claims or exempt negligence or breach of obligations.",
            "Accommodation does not allow pets. Ask in advance for other services; access for assistance animals is handled under applicable regulations. Accommodation check-in starts at 15:00 and check-out must take place before 13:00."
          ]
        },
        {
          "id": "uso-sitio-contenidos",
          "title": "7. Website use and informational content",
          "paragraphs": [
            "Use the website without impersonating others, attempting to access other people’s information, interfering with systems or submitting unlawful content. Do not enter full card numbers, security codes or passwords in contact forms or chat. Use Bold’s interface for payment.",
            "Text, photographs, designs and other content may be protected by intellectual property rights. Viewing them does not grant a general license to exploit them; request permission where required, respecting uses allowed by law. External maps, videos, payments and links are also subject to their providers’ conditions, without removing the service provider’s own obligations for the booked service."
          ]
        },
        {
          "id": "chat-datos-disponibilidad",
          "title": "8. Assistant, personal information and technical availability",
          "paragraphs": [
            "The chat may use artificial intelligence and may make mistakes. To confirm a booking, refund or specific condition, rely on confirmation from the system or team as appropriate for the service. An informational assistant response does not by itself establish approved payment or guaranteed availability. If you find a contradiction with an accepted offer, request a review without losing your rights.",
            "The privacy policy describes data processing and the tools used. Reading the authorizations page does not grant consent. Technical interruptions do not remove obligations for services already booked or justify ignoring received payments. If an error affects your purchase, keep the reference and contact the team."
          ]
        },
        {
          "id": "reclamaciones-vigencia",
          "title": "9. Complaints, applicable law and versions",
          "paragraphs": [
            "For clarification or complaints, write to contacto@varsana.com or contact +57 3214538242 with the service, reference, facts and requested resolution. The case will be reviewed with supporting records under applicable Colombian law, including consumer and data protection rules where relevant.",
            "These terms do not require waiving access to the Superintendencia de Industria y Comercio or other competent authorities and do not impose a general limitation of liability. Changes will be identified by version and date and apply prospectively; they do not replace the conditions of an earlier purchase or create acceptance through silence. An inapplicable provision will not be interpreted to reduce mandatory rights."
          ]
        }
      ]
    },
    {
      "slug": "normas-de-visita",
      "title": "Visitor and community rules",
      "summary": "Practical agreements to care for people, the space and the environment during visits, activities, accommodation and volunteering.",
      "sections": [
        {
          "id": "preparar-visita",
          "title": "1. Prepare for your visit",
          "paragraphs": [
            "Confirm your date, service and participants before travelling to Varsana Eco Yoga Aldea at Km28 vía Silvania–Granada, Granada, Cundinamarca, Colombia. Check the meeting point and instructions for your activity. A submitted request is not a confirmed booking.",
            "Bring clothing and footwear suitable for the setting and ask about any activity-specific equipment. If you need an accessibility adjustment or information to decide whether to participate, contact contacto@varsana.com or +57 3214538242 before visiting so that actual options can be reviewed."
          ]
        },
        {
          "id": "respeto-convivencia",
          "title": "2. Respect, quiet and shared spaces",
          "paragraphs": [
            "Treat visitors, residents, volunteers and staff respectfully. Harassment, discrimination, threats and violence are not allowed. Respect privacy and community practices without imposing beliefs on others.",
            "Keep conversations and devices at a considerate volume and follow guidance on rest and shared spaces. Leave areas clean, return borrowed items and ask before entering private or working areas or spaces reserved for an activity."
          ]
        },
        {
          "id": "alimentacion-sustancias",
          "title": "3. Food and a substance-free space",
          "paragraphs": [
            "Food on the premises is vegetarian, without meat, fish or eggs. Respect this approach when bringing or consuming food and discuss any particular needs with the team before visiting.",
            "Give advance notice of relevant allergies or dietary restrictions so options can be assessed. A trace-free kitchen is not guaranteed, and you should not assume every dish is suitable for a particular allergy. Share only essential health information through an agreed channel.",
            "Alcohol, drugs and tobacco may not be consumed on the premises. If you use prescribed medication, this rule does not replace your treatment; ask how to store it and meet your needs safely without sharing unnecessary clinical information."
          ]
        },
        {
          "id": "naturaleza-seguridad",
          "title": "4. Nature, trails and safety",
          "paragraphs": [
            "Stay on designated trails and in permitted areas, protect plants and wildlife and do not leave waste. Do not light fires or handle tools, installations or equipment without authorization and instructions. Use water and energy responsibly.",
            "Terrain and weather may change activity conditions. Follow reasonable safety instructions and report risks or ask for help when needed. The team may adjust or suspend an activity for safety, explaining the appropriate alternatives.",
            "Acknowledging natural risks does not mean accepting every harm or waiving claims. Weather is not a general exemption from negligence or breach of obligations; substantial changes and unprovided services are reviewed under the payment policy and applicable rights."
          ]
        },
        {
          "id": "yoga-bienestar",
          "title": "5. Yoga, wellbeing and informed decisions",
          "paragraphs": [
            "Ask about the content, intensity and conditions of each practice before participating. Respect your limits, tell the facilitator what adjustment you need and stop if you feel unwell. If you have medical questions about an activity, consult a healthcare professional.",
            "Yoga and wellbeing experiences do not replace diagnosis, treatment or emergency care, and medical outcomes are not guaranteed. Participation is not a general waiver of rights or authorization to use health information or images. You may choose not to take part in a practice; any booking consequences are reviewed under the agreed conditions and the law."
          ]
        },
        {
          "id": "menores-voluntariado",
          "title": "6. Minors and volunteer participants",
          "paragraphs": [
            "Minors must be accompanied by a responsible adult, with supervision appropriate to the setting and activity. Ask which documents and authorizations apply to your situation; notarized authorization from both parents is not universally required.",
            "The current volunteering program is for adults aged 18 or over. The team must accept the application before travel. Tasks, shared living, contributions and stay conditions are agreed in advance; do not assume a place or task is assigned merely because you completed the form."
          ]
        },
        {
          "id": "hospedaje-animales",
          "title": "7. Accommodation and animals",
          "paragraphs": [
            "Accommodation check-in starts at 15:00 and check-out must take place before 13:00. Coordinate any different needs with the team before arrival; requesting an exception does not mean it has been approved. Care for the room, bedding and shared spaces and report damage promptly.",
            "Accommodation does not allow pets. For other services, ask in advance whether you may bring a pet and under what conditions. Access for assistance animals will be handled under applicable regulations and is distinct from general permission for pets."
          ]
        },
        {
          "id": "privacidad-pertenencias",
          "title": "8. Photographs, belongings and identity documents",
          "paragraphs": [
            "Ask permission before photographing, recording or publishing content in which other people are identifiable, especially minors. Respect refusals and private spaces. Visiting does not by itself authorize Varsana or third parties to use your image or voice for advertising.",
            "Take care of your belongings and report any loss or incident to the team. This recommendation is not a blanket exclusion of liability for property. Identity documents must not be retained as security; any necessary verification must have a legitimate purpose and proportionate data handling."
          ]
        },
        {
          "id": "incidentes-medidas",
          "title": "9. Questions, incidents and community measures",
          "paragraphs": [
            "If an incident occurs, notify the team on site and seek assistance appropriate to the urgency. For inquiries and follow-up, use contacto@varsana.com or +57 3214538242. This contact channel is not presented as a medical emergency line and does not replace public emergency services.",
            "If conduct puts people or the premises at risk, the team may ask for it to stop and take proportionate protective measures, including ending participation when necessary. Reasons must be explained and contractual effects and applicable rights reviewed; these rules do not authorize arbitrary fines, retention of documents or automatic loss of all rights to complain."
          ]
        }
      ]
    },
    {
      "slug": "autorizaciones",
      "title": "Data, communications and image authorizations",
      "summary": "Information about your choices concerning personal data, marketing, health information and images, and how to exercise your rights.",
      "sections": [
        {
          "id": "alcance-modelos",
          "title": "1. Your choices about your data",
          "paragraphs": [
            "This page explains the purposes for which your data may be used and the choices you can make. Reading it, browsing, visiting Varsana or paying does not itself record or grant authorization.",
            "To ask how your data is used or manage an authorization, email contacto@varsana.com. The privacy policy describes the data, tools used and your rights."
          ]
        },
        {
          "id": "datos-contacto",
          "title": "2. Handling enquiries",
          "paragraphs": [
            "When you request assistance, your name, contact details and enquiry are used to respond and follow up. Processing must have authorization when required or another legal basis.",
            "Requesting assistance does not subscribe you to promotions. If you prefer not to use the artificial intelligence assistant, you can use the official email address. Do not share unnecessary sensitive information in chat."
          ]
        },
        {
          "id": "datos-compra",
          "title": "3. Purchases and bookings",
          "paragraphs": [
            "Identification and contact details, the service, dates, participants and transaction records are used to manage the purchase, verify payment, confirm the booking and handle changes or complaints.",
            "Optional data is distinguished from information necessary for the transaction. The phone number is optional in direct purchases. Enter card details in Bold, not in chat or email. Buying does not authorize marketing or image use."
          ]
        },
        {
          "id": "datos-voluntariado",
          "title": "4. Volunteer applications",
          "paragraphs": [
            "Application data allows the team to assess the request and coordinate a possible stay: contact details, age, country, languages, dates, skills, experience and motivation. Applying does not confirm a booking and the current programme requires participants to be at least 18.",
            "Links and social media details you choose to provide are voluntary. Health information, marketing and image use involve separate choices."
          ]
        },
        {
          "id": "datos-salud",
          "title": "5. Sensitive health information",
          "paragraphs": [
            "Health information is sensitive and providing it is optional. If you choose to share it to request an adjustment or care need, provide only what is necessary and ask about its purpose, recipients and retention.",
            "Refusing to provide that information does not make access conditional on that data. Objective activity safety requirements must be explained proportionately, without turning authorization into a waiver of your rights."
          ]
        },
        {
          "id": "comunicaciones-comerciales",
          "title": "6. Optional marketing communications",
          "paragraphs": [
            "Receiving news or promotions is voluntary and separate from a purchase, enquiry or application. The choice must identify the channels you accept and must not be preselected.",
            "You can decline promotions or ask to withdraw that authorization without affecting assistance or a booked service. Booking confirmations and messages necessary for service delivery are operational communications, not a marketing subscription."
          ]
        },
        {
          "id": "imagen-voz",
          "title": "7. Optional image and voice use",
          "paragraphs": [
            "Promotional use of your image or voice requires specific authorization where applicable. Before choosing, you must be told the activity, purpose, publication channels, scope and duration.",
            "You can refuse that use without losing access to the service because of your refusal. Buying, appearing in a group photograph or attending an event does not replace valid individual authorization. You can ask about a particular use or request that future uses stop where appropriate."
          ]
        },
        {
          "id": "menores",
          "title": "8. Children’s data and images",
          "paragraphs": [
            "Processing children’s data and using their images must respect their best interests, rights, representation and applicable authorizations, including their participation according to age and maturity.",
            "Marketing and image choices are separate from data necessary to organize a visit. An adult’s authorization does not remove a child’s own rights."
          ]
        },
        {
          "id": "registro-elecciones",
          "title": "9. Enquiring about an authorization",
          "paragraphs": [
            "You can ask about authorized purposes and request proof of your authorization where appropriate. Service management, sensitive data, promotions and image use must be distinguished.",
            "This page provides information and is not an authorization form. Reading it or continuing to browse does not record a choice."
          ]
        },
        {
          "id": "derechos-contacto",
          "title": "10. Withdrawing authorizations and contact",
          "paragraphs": [
            "To enquire, correct information or request withdrawal of an authorization or deletion where appropriate, email contacto@varsana.com or contact +57 3214538242. Identify the purpose and channel involved in your request.",
            "Withdrawing an optional authorization does not affect a purchase or booked service. Valid legal or contractual retention duties are assessed according to the circumstances; the privacy policy explains how to exercise your rights."
          ]
        }
      ]
    }
  ]
};

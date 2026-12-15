export type LegalLocale = 'es' | 'en';

export interface LegalSection {
  id: string;
  title: string;
  paragraphs: string[];
  items?: string[];
}

export interface LegalDocument {
  slug: string;
  title: string;
  summary: string;
  sections: LegalSection[];
  reviewPoints: string[];
}

export const LEGAL_VERSION = '2026-12-15.1';
export const LEGAL_UPDATED = '2026-12-15';

export const legalDocuments: Record<LegalLocale, LegalDocument[]> = {
  es: [
    {
      slug: 'politica-de-pagos-y-reservaciones',
      title: 'Política de pagos y reservaciones',
      summary: 'Cómo comprar, confirmar una reserva, solicitar cambios y usar saldos a favor, sin limitar los derechos obligatorios del consumidor.',
      sections: [
        {
          id: 'alcance-vigencia',
          title: '1. Alcance y condiciones aplicables',
          paragraphs: [
            'Esta política corresponde a los servicios ofrecidos bajo el nombre comercial Varsana Eco Yoga Aldea. La ficha del servicio y la confirmación deben precisar fecha, participantes, inclusiones y precio. Antes de contratar, consulta también los términos y condiciones y solicita por el canal oficial la identificación jurídica del prestador, todavía sujeta a verificación documental.',
            'Estas condiciones se proponen para compras realizadas desde la publicación de esta versión. No sustituyen retroactivamente las condiciones de compras anteriores. Para una compra previa se revisarán lo contratado y la ley aplicable; la vigencia comercial de 90 días aquí prevista no reduce un derecho o beneficio ya adquirido.',
          ],
        },
        {
          id: 'precios-cupos',
          title: '2. Precio total, participantes y disponibilidad',
          paragraphs: [
            'Los precios se expresan en pesos colombianos, COP. Antes de pagar debes poder revisar el total, los conceptos incluidos y cualquier cargo aplicable. Consulta antes de continuar si una inclusión, exclusión o tarifa no resulta clara; no aceptes cobros adicionales que no te hayan sido informados y que no correspondan conforme a la ley.',
            'Los cupos se cuentan por persona. Una tarifa de pareja o grupo se aplica según el número de personas y las condiciones de la ficha; su nombre no convierte un cupo individual en dos entradas. El total y la cantidad de asistentes elegidos deben coincidir con el resumen de compra.',
            'Abrir un formulario, consultar disponibilidad o iniciar el pago no garantiza un cupo definitivo. Las órdenes pendientes pueden expirar internamente y liberar disponibilidad si la compra no se completa.',
          ],
        },
        {
          id: 'pago-confirmacion',
          title: '3. Compra directa y confirmación del pago',
          paragraphs: [
            'Los eventos y pasadías habilitados para compra directa se pagan al 100 % mediante Bold. La confirmación de la reserva depende de que el servidor verifique el pago aprobado; el sistema envía la confirmación al correo indicado. La pantalla de retorno, un débito bancario o una captura por sí solos no sustituyen esa verificación. No necesitas enviar una captura por WhatsApp para confirmar una compra correctamente aprobada.',
            'Si ves un débito pero no tienes confirmación, no repitas el pago antes de consultar al equipo. Revisa la carpeta de correo no deseado y comunica la referencia de la orden, fecha, importe y correo de compra a contacto@varsana.com o al +57 3214538242. No envíes números completos de tarjetas, códigos de seguridad ni contraseñas.',
            'Un pago que requiera revisión manual, por ejemplo después de expirar la orden, debe ser conciliado por el equipo antes de confirmar el servicio. Si no puede prestarse, se gestionará la solución y la devolución que corresponda; el débito no autoriza a prometer un cupo inexistente.',
          ],
        },
        {
          id: 'reservas-asistidas',
          title: '4. Hospedaje, voluntariado y grupos',
          paragraphs: [
            'El hospedaje y el voluntariado requieren cotización o revisión y aceptación del equipo. Una consulta, solicitud de fechas o postulación al voluntariado no constituye una reserva confirmada. El equipo debe comunicar por escrito disponibilidad, condiciones económicas, servicios incluidos y forma de confirmación antes de que aceptes la propuesta.',
            'Para grupos de más de 10 personas, coordina directamente con el equipo. Dividir una misma reserva grupal en varias órdenes no cambia el número total de participantes a efectos de los plazos de modificación. Una condición particular debe quedar informada y aceptada antes de contratar y no puede desconocer derechos obligatorios.',
          ],
        },
        {
          id: 'cambios-fecha',
          title: '5. Cambios solicitados por la persona compradora',
          paragraphs: [
            'Solicita el cambio por el canal oficial e identifica tu reserva y la nueva fecha deseada. Para reservas individuales o de hasta 10 personas, la solicitud debe recibirse con al menos 3 días calendario de antelación a la fecha reservada. Para grupos de más de 10 personas, el plazo es de al menos 15 días calendario. Se comparan la fecha de recepción de la solicitud y la fecha del servicio según el calendario de Colombia.',
            'Todo cambio está sujeto a disponibilidad y confirmación escrita del equipo; enviar la solicitud no modifica por sí solo la reserva. Si la nueva opción cuesta más, debes cubrir la diferencia informada antes de confirmar. Si cuesta menos, la diferencia queda como saldo a favor con la vigencia indicada en esta política, salvo que corresponda otra solución por un derecho obligatorio.',
            'Si no hay una fecha disponible que puedas aceptar, puedes solicitar el saldo comercial descrito a continuación. Para solicitudes fuera del plazo también se revisa esa alternativa, sin prometer el traslado inmediato a una fecha sin cupos.',
          ],
        },
        {
          id: 'cancelaciones-creditos',
          title: '6. Cancelación voluntaria, inasistencia y saldo a favor',
          paragraphs: [
            'Si cancelas voluntariamente o no asistes, la alternativa comercial es un saldo a favor por el importe pagado del servicio no utilizado, sin devolución automática de dinero por esa sola causa. Puedes solicitar su registro al equipo incluso en caso de inasistencia. Esta regla no sustituye ni restringe el retracto, la reversión del pago, la garantía u otros derechos obligatorios que sean aplicables al caso.',
            'El saldo tiene vigencia de 90 días calendario contados desde la fecha originalmente reservada para el servicio, no desde la solicitud de cancelación ni desde una reprogramación posterior. Debes coordinar y realizar el nuevo servicio dentro de esa vigencia, con disponibilidad y confirmación escrita. El equipo debe indicar por escrito el valor y la fecha de vencimiento del saldo.',
            'El saldo se aplica al precio vigente del nuevo servicio: pagas cualquier diferencia superior y conservas el remanente si el precio es menor, con el mismo vencimiento original. No se convierte automáticamente en efectivo ni renueva su plazo por cambios sucesivos. Al terminar la vigencia concluye este beneficio comercial, sin afectar obligaciones legales pendientes ni derechos que deban reconocerse.',
          ],
        },
        {
          id: 'cambios-varsana',
          title: '7. Cancelación o cambio sustancial por Varsana',
          paragraphs: [
            'Si Varsana cancela o modifica sustancialmente el servicio contratado, te informará por los datos de contacto disponibles. Podrás elegir entre una reprogramación equivalente que aceptes o la devolución correspondiente al servicio no prestado. No se impondrá un saldo a favor como única solución ni se considerará aceptada una alternativa por tu silencio.',
            'El clima y las condiciones del entorno pueden requerir ajustes por seguridad. No constituyen una exoneración general de responsabilidad ni eliminan los derechos que correspondan por un servicio no prestado o por un cambio sustancial. El equipo explicará el ajuste y las opciones aplicables a la reserva concreta.',
          ],
        },
        {
          id: 'derechos-reembolsos',
          title: '8. Derechos legales y gestión de devoluciones',
          paragraphs: [
            'La procedencia del retracto, la reversión del pago, la garantía y otros mecanismos de protección depende del servicio, la operación y los supuestos legales. Esta política no afirma que siempre procedan ni que estén excluidos por tratarse de turismo. Puedes pedir que tu caso se examine expresamente bajo el derecho que invocas y acudir a las autoridades competentes cuando corresponda.',
            'Las devoluciones se tramitan manualmente con el equipo; hoy no existe un reembolso automático desde el sitio. Se verifican la orden, el pago, el motivo y los datos estrictamente necesarios para devolver. El equipo informará el procedimiento y los plazos aplicables al caso y al medio de pago, respetando los plazos legales; no se promete aquí un plazo bancario o de atención no verificado.',
          ],
        },
        {
          id: 'contacto-soportes',
          title: '9. Solicitudes y soportes',
          paragraphs: [
            'Escribe a contacto@varsana.com o comunícate al +57 3214538242 para cambios, saldos, conciliaciones o devoluciones. Indica el nombre de compra, referencia, fecha reservada, número de personas y la solución que solicitas. Conserva el resumen de compra, la confirmación y las comunicaciones del equipo.',
            'La sede de visita está en Km28 vía Silvania–Granada, Granada, Cundinamarca, Colombia. La atención de una solicitud no exige renunciar a reclamaciones ni entregar el documento de identidad como garantía. Si hay diferencias sobre lo contratado, solicita revisión con los soportes disponibles.',
          ],
        },
      ],
      reviewPoints: [
        'Verificar documentalmente razón social, NIT, domicilio jurídico y calidad del prestador que recibe los pagos; alinear fichas, comprobantes y términos con esa identidad.',
        'Validar jurídicamente los plazos comerciales de 3 y 15 días calendario y el saldo de 90 días, su vencimiento y su aplicación a hospedaje, grupos y voluntariado frente a las condiciones particulares.',
        'Precisar los supuestos y procedimientos de retracto, reversión, garantía y devolución aplicables a cada servicio y medio de pago, sin exclusiones generales de turismo.',
        'Definir el circuito manual de conciliación y devoluciones, responsables internos y comunicaciones con plazos ajustados a la ley y a los proveedores.',
        'Conservar evidencia de la versión informada y aceptada en cada compra y revisar las compras anteriores sin sustituir retroactivamente sus condiciones.',
      ],
    },
    {
      slug: 'politica-de-privacidad',
      title: 'Política de privacidad y tratamiento de datos',
      summary: 'Qué datos se usan para atenderte, gestionar servicios y operar el sitio; qué tecnologías intervienen y cómo ejercer tus derechos.',
      sections: [
        {
          id: 'responsable-contacto',
          title: '1. Identificación y canal de privacidad',
          paragraphs: [
            'Varsana Eco Yoga Aldea es el nombre comercial utilizado en este sitio. La razón social, el NIT y el domicilio jurídico de quien actúa como responsable del tratamiento están sujetos a verificación documental. Esta información no debe confundirse con una identificación jurídica ya acreditada. Antes de contratar o de suministrar datos sensibles, solicita la identificación actual al canal oficial.',
            'Puedes dirigir consultas de privacidad a contacto@varsana.com o al +57 3214538242. La sede de visita se encuentra en Km28 vía Silvania–Granada, Granada, Cundinamarca, Colombia; esta dirección de visita no acredita por sí sola el domicilio jurídico del responsable.',
          ],
        },
        {
          id: 'datos-recopilados',
          title: '2. Datos que se reciben',
          paragraphs: [
            'Los datos dependen del canal y del servicio solicitado. Entrega solo lo necesario y no incluyas datos de terceros sin una justificación y autorización que corresponda. El teléfono es opcional en la compra directa, aunque puede ser requerido para coordinar una postulación u otro servicio que lo indique.',
          ],
          items: [
            'Compra y reserva: nombre, correo electrónico, teléfono cuando se facilite, servicio, participantes, fechas, referencia de orden, importe y estado de pago.',
            'Contacto y chat: datos de contacto que compartas, contenido de mensajes y antecedentes necesarios para continuar la atención.',
            'Voluntariado: fechas, edad, país, idiomas, habilidades, experiencia, motivación y respuestas de postulación; redes sociales y enlaces son voluntarios. La información de salud es opcional y sensible.',
            'Operación técnica: registros de acceso, información del navegador y conexión, eventos de uso y datos necesarios para prevenir abuso, diagnosticar fallos y proteger el servicio.',
          ],
        },
        {
          id: 'finalidades',
          title: '3. Para qué se usan',
          paragraphs: [
            'Se usan los datos para responder consultas, evaluar postulaciones, preparar cotizaciones, coordinar fechas y participantes, procesar y conciliar pagos, confirmar servicios, atender cambios y reclamaciones y cumplir obligaciones legales. Los registros técnicos ayudan a mantener la seguridad y conocer el funcionamiento del sitio.',
            'Los correos de confirmación y los mensajes necesarios para prestar el servicio son comunicaciones operativas, no una suscripción publicitaria. Las promociones requieren una elección opcional y separada cuando corresponda; comprar, visitar o escribir por chat no equivale por sí solo a autorizar publicidad ni uso promocional de tu imagen.',
          ],
        },
        {
          id: 'autorizacion-datos-sensibles',
          title: '4. Autorización, salud y menores',
          paragraphs: [
            'El tratamiento debe contar con la autorización previa, expresa e informada cuando sea exigible, o con otra habilitación prevista por la ley. La publicación de esta política no demuestra que se haya obtenido autorización. Los modelos de la página de autorizaciones son propuestas para revisión y no registran una elección por el hecho de leerlos.',
            'Los datos de salud son sensibles: responder es facultativo y negarte a entregarlos no condiciona el acceso por ese dato. Si deseas solicitar un ajuste o advertir una necesidad de cuidado, comparte solo la información indispensable por el canal acordado y pide claridad sobre quién la recibirá y para qué. No envíes historias clínicas ni diagnósticos por chat abierto.',
            'El tratamiento de datos de menores debe respetar su interés superior, sus derechos y las autorizaciones que correspondan, incluida su participación según su madurez. El voluntariado actual se dirige a personas de 18 años o más. No se debe usar una autorización de una persona adulta como permiso general para cualquier uso de datos de menores.',
          ],
        },
        {
          id: 'proveedores-destinatarios',
          title: '5. Herramientas y destinatarios',
          paragraphs: [
            'La operación utiliza Cloudflare para el sitio, la base de datos y archivos; Bold para el pago; Resend para correos transaccionales; y Opsroom para CRM, soporte y chat. También existen avisos operativos al equipo por Telegram. Cada herramienta recibe la información necesaria para su función, según la configuración y los acuerdos que deben verificarse.',
            'Si utilizas el asistente, tus mensajes y el contexto necesario para responder pueden enviarse al proveedor de inteligencia artificial conectado a ese servicio. No se identifica aquí un modelo, país de alojamiento o compromiso de no entrenamiento que no esté verificado. Puedes usar el correo oficial para solicitar atención sin aportar información sensible al asistente.',
            'Los proveedores pueden tratar información fuera de Colombia. La relación de encargados, sus roles, las ubicaciones y las condiciones de transmisión o transferencia internacional están pendientes de verificación documental. También podrá comunicarse información cuando exista una obligación legal o un requerimiento válido de autoridad competente.',
          ],
        },
        {
          id: 'cookies-almacenamiento',
          title: '6. Cookies, almacenamiento local y contenido externo',
          paragraphs: [
            'El sitio usa tecnologías con funciones distintas. Esta información describe su uso y no afirma que exista hoy un panel de consentimiento o de preferencias. La mera navegación no se presenta como aceptación de todas las cookies o de todos los tratamientos. Puedes gestionar el almacenamiento y los permisos desde tu navegador, aunque algunas preferencias o funciones pueden dejar de conservarse.',
          ],
          items: [
            'La cookie varsana_locale conserva la preferencia de idioma.',
            'sessionStorage se utiliza para el estado del anuncio durante la sesión.',
            'localStorage conserva el borrador de postulación al voluntariado sin el campo de salud. En un dispositivo compartido conviene borrar el borrador y los datos del sitio al terminar.',
            'El widget de chat puede conservar identificadores o estado de conversación en el navegador según su funcionamiento y configuración.',
            'Umami registra analítica de uso y eventos del sitio; los registros técnicos también se utilizan para seguridad y diagnóstico. No se afirma aquí que toda esta información sea anónima.',
            'Google Maps y YouTube, cuando se carga su contenido externo, pueden recibir información técnica y utilizar tecnologías propias sujetas a sus políticas.',
          ],
        },
        {
          id: 'seguridad-pagos',
          title: '7. Seguridad y datos de pago',
          paragraphs: [
            'Se aplican medidas técnicas y organizativas para reducir riesgos de acceso no autorizado, pérdida o uso indebido. Ningún sistema permite garantizar seguridad absoluta. Evita compartir datos sensibles innecesarios en mensajes y avisa al canal de privacidad si detectas un uso indebido o un incidente relacionado con tus datos.',
            'Introduce los datos de tarjeta únicamente en la interfaz de pago de Bold. No se solicitan contraseñas, números completos de tarjeta ni códigos de seguridad en el chat, correo o WhatsApp. Para revisar una compra bastan inicialmente la referencia, el correo y los datos básicos de la operación; cualquier verificación adicional debe ser pertinente y proporcional.',
          ],
        },
        {
          id: 'conservacion',
          title: '8. Conservación y eliminación',
          paragraphs: [
            'Los datos se conservarán según la finalidad que justificó su obtención y las obligaciones legales, contables, de atención de reclamaciones y de defensa de derechos que resulten aplicables. No se establece aquí un número de meses o años sin respaldo. La matriz de retención por tipo de dato y los procedimientos de eliminación y respaldo requieren validación.',
            'Puedes solicitar la supresión o revocar una autorización cuando proceda. Si debe conservarse parte de la información por una obligación legal o contractual válida, se te explicará el motivo y se limitará su tratamiento a lo necesario. Borrar el almacenamiento del navegador no elimina por sí solo una orden, postulación o conversación ya enviada a los sistemas de atención.',
          ],
        },
        {
          id: 'derechos',
          title: '9. Derechos de las personas titulares',
          paragraphs: [
            'Conforme al régimen colombiano de protección de datos y cuando corresponda, puedes ejercer los siguientes derechos. No se exige aceptar publicidad ni renunciar a reclamaciones para ejercerlos.',
          ],
          items: [
            'Conocer, actualizar y rectificar tus datos personales.',
            'Solicitar prueba de la autorización, salvo las excepciones legales, e información sobre el uso dado a tus datos.',
            'Acceder gratuitamente a los datos personales que hayan sido objeto de tratamiento en los términos legales.',
            'Solicitar revocatoria de la autorización o supresión de datos cuando proceda, sin desconocer deberes válidos de conservación.',
            'Presentar consultas y reclamos ante el canal de privacidad y acudir a la Superintendencia de Industria y Comercio cuando corresponda y se cumplan los requisitos aplicables.',
          ],
        },
        {
          id: 'solicitudes-actualizaciones',
          title: '10. Cómo presentar una solicitud y consultar cambios',
          paragraphs: [
            'Escribe a contacto@varsana.com con el asunto Privacidad o comunícate al +57 3214538242. Describe el derecho que deseas ejercer y los datos que permitan ubicar la relación, como el correo de compra o la referencia. La identidad y la representación se verificarán de forma proporcional; no envíes documentos de identidad completos sin que se haya explicado su necesidad y un canal adecuado.',
            'Las consultas y reclamos deben tramitarse dentro de los términos legales aplicables. La versión y fecha de esta política permiten identificar cambios. Una actualización no autoriza por sí sola una finalidad nueva ni sustituye la autorización adicional que pudiera requerirse. Solicita la información verificada del responsable y del tratamiento cuando la necesites.',
          ],
        },
      ],
      reviewPoints: [
        'Acreditar el responsable actual con razón social, NIT y domicilio jurídico, sin asumir vigentes las identidades de documentos históricos.',
        'Inventariar datos y flujos reales de Cloudflare, Bold, Resend, Opsroom, Telegram, Umami y el proveedor de IA; verificar roles, subencargados, contratos y transmisiones o transferencias internacionales.',
        'Definir una matriz de retención, acceso, eliminación, respaldos e incidentes para órdenes, contactos, chats y postulaciones, con fundamentos legales verificables.',
        'Revisar el campo de salud y el consentimiento general del formulario de voluntariado existente; separar la autorización sensible y limitar sus destinatarios.',
        'Auditar cookies, chat y contenido de Google Maps y YouTube; determinar e implementar los controles previos o preferencias que exija el tratamiento concreto.',
        'Implementar evidencia verificable de las autorizaciones por finalidad y el procedimiento de consultas y reclamos conforme a los términos legales.',
      ],
    },
    {
      slug: 'terminos-y-condiciones',
      title: 'Términos y condiciones',
      summary: 'Condiciones para consultar el sitio y contratar servicios de Varsana, con información previa, confirmación y vías de reclamación.',
      sections: [
        {
          id: 'identificacion',
          title: '1. Nombre comercial e identificación pendiente',
          paragraphs: [
            'El sitio presenta servicios bajo el nombre comercial Varsana Eco Yoga Aldea. La razón social, el NIT y el domicilio jurídico de la persona que presta y contrata los servicios están sujetos a verificación documental. El nombre comercial no reemplaza esa identificación ni acredita por sí solo una entidad jurídica concreta.',
            'Antes de contratar, solicita la identificación actual y los datos de facturación que correspondan a contacto@varsana.com o al +57 3214538242. La sede de visita está en Km28 vía Silvania–Granada, Granada, Cundinamarca, Colombia; no se presenta esta ubicación como domicilio jurídico ya verificado.',
          ],
        },
        {
          id: 'oferta-informacion',
          title: '2. Información del servicio antes de contratar',
          paragraphs: [
            'Cada ficha o cotización debe describir el servicio, fecha o duración, participantes, precio total en COP, inclusiones, exclusiones y condiciones particulares relevantes. Las imágenes y descripciones ayudan a conocer la experiencia, pero no sustituyen la información concreta de la oferta que aceptas. Consulta cualquier diferencia antes de pagar.',
            'El sitio distingue eventos y pasadías de compra directa de hospedaje y voluntariado coordinados con el equipo. La disponibilidad puede cambiar. Una consulta o formulario abierto no equivale a una promesa de cupo ni a una aceptación de la solicitud.',
          ],
        },
        {
          id: 'contratacion',
          title: '3. Proceso de compra y aceptación',
          paragraphs: [
            'En eventos y pasadías de compra directa revisa fecha, cantidad de personas, tarifa y total antes de pagar el 100 % mediante Bold. La reserva se confirma cuando el servidor verifica el pago aprobado y se comunica la confirmación al correo registrado. No se exige captura por WhatsApp. Si hay débito sin confirmación, consulta antes de pagar nuevamente.',
            'En hospedaje y voluntariado se requiere revisión, cotización y aceptación por el equipo, con condiciones comunicadas por escrito. Postularte o pedir fechas no confirma una estancia. Las condiciones que deban aceptarse se deben presentar antes de contratar; visitar el sitio o leer estas páginas no constituye por sí solo consentimiento contractual ni autorización para cualquier tratamiento de datos.',
          ],
        },
        {
          id: 'participantes',
          title: '4. Participantes, menores y voluntariado',
          paragraphs: [
            'Proporciona datos de contacto correctos y verifica que la reserva refleje a todas las personas asistentes. Los cupos son por persona y las tarifas de pareja o grupo se interpretan según la ficha. Quien organiza una visita grupal debe comunicar las condiciones a sus integrantes sin atribuirse una representación que no tenga.',
            'Las visitas de menores requieren acompañamiento de una persona adulta responsable y los documentos y autorizaciones aplicables a la situación. No se establece aquí una exigencia universal de autorización notarial de ambos padres. El programa actual de voluntariado es para personas de 18 años o más; sus tareas, aporte, convivencia y alcance deben aclararse antes de aceptar la estancia.',
          ],
        },
        {
          id: 'pagos-cambios',
          title: '5. Pagos, cambios y devoluciones',
          paragraphs: [
            'La política de pagos y reservaciones desarrolla la conciliación, los cambios y los saldos. Como condición comercial para nuevas compras, las solicitudes de cambio requieren al menos 3 días calendario para reservas de hasta 10 personas y 15 días calendario para grupos mayores, siempre con disponibilidad y confirmación escrita.',
            'El saldo comercial por cancelación voluntaria o inasistencia tiene una vigencia de 90 días calendario desde la fecha originalmente reservada y no supone devolución automática. No limita el retracto, la reversión, la garantía ni otros derechos obligatorios que procedan. Si Varsana cancela o cambia sustancialmente el servicio, podrás elegir reprogramación equivalente o devolución del servicio no prestado; no se impondrá únicamente un crédito.',
            'Las devoluciones se gestionan manualmente por el equipo, no automáticamente en la web. Las condiciones nuevas no alteran retroactivamente compras previas. Guarda tu confirmación y la versión de las condiciones informadas al comprar.',
          ],
        },
        {
          id: 'convivencia-seguridad',
          title: '6. Convivencia, salud y entorno natural',
          paragraphs: [
            'Durante la visita se aplican las normas de convivencia y las instrucciones razonables de seguridad. La alimentación es vegetariana, sin carnes, pescado ni huevos; avisa sobre alergias sin asumir que existe garantía de ausencia de trazas. No se permite consumo de alcohol, drogas o tabaco en el espacio.',
            'Las actividades de yoga y bienestar no sustituyen atención médica ni garantizan resultados terapéuticos. Puedes preguntar por la actividad, expresar tus límites y detener tu participación si lo necesitas. Informar los riesgos del entorno y respetar decisiones de seguridad no implica una renuncia general a reclamar ni exonera negligencia o incumplimiento.',
            'El hospedaje no admite mascotas. Para otros servicios consulta previamente; el acceso de animales de asistencia se trata conforme a la normativa aplicable. El ingreso al hospedaje es desde las 15:00 y la salida debe realizarse antes de las 13:00.',
          ],
        },
        {
          id: 'uso-sitio-contenidos',
          title: '7. Uso del sitio y contenido informativo',
          paragraphs: [
            'Utiliza el sitio sin suplantar identidades, intentar acceder a datos ajenos, interferir con los sistemas o enviar contenido ilícito. No introduzcas números completos de tarjetas, códigos de seguridad ni contraseñas en formularios de contacto o chat. Utiliza la interfaz de Bold para el pago.',
            'Los textos, fotografías, diseños y demás contenidos pueden estar protegidos por derechos de propiedad intelectual. Su consulta no concede una licencia general para explotarlos; solicita permiso cuando corresponda, respetando los usos permitidos por la ley. Los mapas, videos, pagos y enlaces externos se rigen también por las condiciones de sus respectivos proveedores, sin eliminar las obligaciones propias del prestador del servicio contratado.',
          ],
        },
        {
          id: 'chat-datos-disponibilidad',
          title: '8. Asistente, datos personales y disponibilidad técnica',
          paragraphs: [
            'El chat puede usar inteligencia artificial y puede cometer errores. Para confirmar una reserva, una devolución o una condición particular, utiliza la confirmación del sistema o del equipo según el servicio. Una respuesta informativa del asistente no acredita por sí sola pago aprobado ni disponibilidad garantizada. Si detectas una contradicción con una oferta aceptada, solicita revisión sin que ello elimine tus derechos.',
            'La política de privacidad describe el tratamiento de datos y las herramientas utilizadas. Los modelos públicos de autorizaciones no capturan consentimiento por su lectura. Puede haber interrupciones técnicas; esto no permite desconocer pagos recibidos ni obligaciones de servicios ya contratados. Si un error afecta tu compra, conserva la referencia y consulta al equipo.',
          ],
        },
        {
          id: 'reclamaciones-vigencia',
          title: '9. Reclamaciones, ley aplicable y versiones',
          paragraphs: [
            'Para aclaraciones o reclamos escribe a contacto@varsana.com o comunícate al +57 3214538242 indicando el servicio, referencia, hechos y solución solicitada. Se revisará el caso con sus soportes y bajo la normativa colombiana aplicable, incluidas las reglas de protección al consumidor y de datos personales cuando correspondan.',
            'Estos términos no imponen una renuncia a acudir a la Superintendencia de Industria y Comercio u otras autoridades competentes, ni una limitación general de responsabilidad. Los cambios se identificarán por versión y fecha y regirán hacia adelante; no sustituyen las condiciones de una compra anterior ni crean una aceptación por silencio. Si una disposición resulta inaplicable, no se interpretará para reducir derechos obligatorios.',
          ],
        },
      ],
      reviewPoints: [
        'Verificar identidad y representación del contratante, NIT, domicilio jurídico, facturación y registros o habilitaciones sectoriales que resulten exigibles; no publicar números no acreditados.',
        'Revisar formación del contrato electrónico, información previa y evidencia de aceptación por versión para compra directa y cotizaciones asistidas.',
        'Determinar el régimen aplicable a cada servicio, incluidos hospedaje, bienestar y voluntariado, y revisar alcance de tareas, aportes y seguridad sin presumir exenciones o relaciones jurídicas.',
        'Validar los documentos y autorizaciones para visitas con menores y las medidas de accesibilidad y animales de asistencia.',
        'Alinear responsabilidad, información comercial, reclamaciones y reglas de devolución con derechos obligatorios y con las condiciones efectivamente contratadas.',
      ],
    },
    {
      slug: 'normas-de-visita',
      title: 'Normas de visita y convivencia',
      summary: 'Acuerdos prácticos para cuidar a las personas, el espacio y el entorno durante visitas, actividades, hospedaje y voluntariado.',
      sections: [
        {
          id: 'preparar-visita',
          title: '1. Prepara tu visita',
          paragraphs: [
            'Confirma fecha, servicio y participantes antes de desplazarte a Varsana Eco Yoga Aldea, en Km28 vía Silvania–Granada, Granada, Cundinamarca, Colombia. Revisa el punto de encuentro y las indicaciones de tu actividad. Una solicitud enviada no equivale a una reserva confirmada.',
            'Lleva ropa y calzado adecuados para el entorno y consulta los elementos específicos de la actividad. Si necesitas un ajuste de accesibilidad o información para decidir tu participación, escríbenos a contacto@varsana.com o al +57 3214538242 antes de la visita para revisar las opciones reales.',
          ],
        },
        {
          id: 'respeto-convivencia',
          title: '2. Respeto, tranquilidad y espacios compartidos',
          paragraphs: [
            'Trata con respeto a visitantes, residentes, voluntariado y equipo. No se admiten acoso, discriminación, amenazas ni violencia. Respeta la intimidad y las prácticas de la comunidad sin imponer creencias a otras personas.',
            'Cuida el volumen de conversaciones y dispositivos y sigue las indicaciones para descansar y usar espacios compartidos. Mantén limpios los lugares que utilices, devuelve los elementos prestados y consulta antes de entrar en áreas privadas, de trabajo o reservadas para una actividad.',
          ],
        },
        {
          id: 'alimentacion-sustancias',
          title: '3. Alimentación y espacio libre de sustancias',
          paragraphs: [
            'La alimentación del espacio es vegetariana, sin carnes, pescado ni huevos. Respeta esta orientación al introducir o consumir alimentos y consulta con el equipo cualquier necesidad particular antes de la visita.',
            'Avisa con anticipación sobre alergias o restricciones relevantes para valorar opciones. No se garantiza una cocina libre de trazas ni se debe asumir que todas las preparaciones son aptas para una alergia concreta. Comparte solo los datos de salud indispensables y por un canal acordado.',
            'No se permite consumir alcohol, drogas ni tabaco en el espacio. Si utilizas medicación prescrita, esta norma no sustituye tu tratamiento; consulta cómo conservarla y atender tus necesidades de forma segura sin compartir información clínica innecesaria.',
          ],
        },
        {
          id: 'naturaleza-seguridad',
          title: '4. Naturaleza, recorridos y seguridad',
          paragraphs: [
            'Permanece en senderos y áreas habilitadas, cuida la flora y la fauna y no dejes residuos. No enciendas fuego ni manipules herramientas, instalaciones o equipos sin autorización e indicaciones. Usa el agua y la energía de manera responsable.',
            'El terreno y el clima pueden cambiar las condiciones de una actividad. Sigue las instrucciones razonables de seguridad y avisa si detectas un riesgo o necesitas ayuda. El equipo puede ajustar o suspender una actividad por seguridad, explicando las alternativas que correspondan.',
            'Reconocer riesgos naturales no supone aceptar cualquier daño ni renunciar a reclamar. El clima no constituye una exoneración general de negligencia o incumplimiento; los cambios sustanciales y servicios no prestados se revisan según la política de pagos y los derechos aplicables.',
          ],
        },
        {
          id: 'yoga-bienestar',
          title: '5. Yoga, bienestar y decisión informada',
          paragraphs: [
            'Pregunta por el contenido, la intensidad y las condiciones de cada práctica antes de participar. Escucha tus límites, informa al facilitador sobre el ajuste que necesitas y detente si sientes malestar. Si tienes dudas médicas sobre una actividad, consulta con un profesional de salud.',
            'El yoga y las experiencias de bienestar no reemplazan diagnóstico, tratamiento ni atención de urgencias, y no se garantizan resultados médicos. Participar no implica una renuncia general a tus derechos ni una autorización para usar datos de salud o imágenes. Puedes decidir no realizar una práctica; las consecuencias sobre una reserva se revisan según las condiciones contratadas y la ley.',
          ],
        },
        {
          id: 'menores-voluntariado',
          title: '6. Menores y participantes del voluntariado',
          paragraphs: [
            'Las personas menores de edad deben estar acompañadas por una persona adulta responsable, con supervisión apropiada al lugar y a la actividad. Consulta los documentos y autorizaciones aplicables a tu situación; no se exige de manera universal una autorización notarial de ambos padres.',
            'El voluntariado actual es para mayores de edad, desde los 18 años. La postulación debe ser aceptada por el equipo antes del viaje. Las tareas, convivencia, aporte y condiciones de la estancia se acuerdan previamente; no asumas una plaza o una tarea por haber completado el formulario.',
          ],
        },
        {
          id: 'hospedaje-animales',
          title: '7. Hospedaje y animales',
          paragraphs: [
            'En hospedaje, el ingreso es desde las 15:00 y la salida debe realizarse antes de las 13:00. Coordina con el equipo cualquier necesidad distinta antes de tu llegada; una solicitud de excepción no equivale a aprobación. Cuida la habitación, la ropa de cama y los espacios compartidos e informa de inmediato los desperfectos.',
            'El hospedaje no admite mascotas. En otros servicios consulta previamente si puedes asistir con una mascota y bajo qué condiciones. El acceso de animales de asistencia se atenderá conforme a la normativa aplicable y no se confunde con una autorización general para mascotas.',
          ],
        },
        {
          id: 'privacidad-pertenencias',
          title: '8. Fotografías, pertenencias y documentos',
          paragraphs: [
            'Pide permiso antes de fotografiar, grabar o publicar contenido en el que otras personas sean identificables, especialmente menores. Respeta una negativa y los espacios de intimidad. La visita no autoriza por sí misma a Varsana ni a terceros a utilizar tu imagen o voz para publicidad.',
            'Cuida tus pertenencias y comunica cualquier pérdida o incidente al equipo. Esta recomendación no constituye una exclusión general de responsabilidad por bienes. Los documentos de identidad no deben retenerse como garantía; cualquier verificación necesaria debe tener una finalidad legítima y un tratamiento proporcional de los datos.',
          ],
        },
        {
          id: 'incidentes-medidas',
          title: '9. Dudas, incidentes y medidas de convivencia',
          paragraphs: [
            'Si ocurre un incidente, avisa al equipo presente y solicita ayuda adecuada a la urgencia. Para consultas y seguimiento utiliza contacto@varsana.com o el +57 3214538242. Este canal de contacto no se presenta como una línea de emergencias médicas ni sustituye los servicios públicos de emergencia.',
            'Ante una conducta que ponga en riesgo a personas o al lugar, el equipo puede pedir que se detenga y adoptar medidas proporcionadas de protección, incluida la interrupción de la participación cuando sea necesaria. Deben explicarse los motivos y revisarse los efectos contractuales y los derechos aplicables; estas normas no autorizan multas arbitrarias, retención de documentos ni pérdida automática de todo derecho a reclamar.',
          ],
        },
      ],
      reviewPoints: [
        'Validar las normas con la operación real y documentar ajustes razonables de accesibilidad y el tratamiento legal de animales de asistencia.',
        'Precisar protocolos de riesgo, incidentes y atención de emergencias por actividad, sin prometer seguros o capacidades no acreditadas.',
        'Revisar acompañamiento, documentos y autorizaciones para menores según actividad y situación de representación, sin exigir formalidades generales sin fundamento.',
        'Alinear alimentación, alergias, uso de datos de salud y medidas de seguridad con procedimientos verificables y personal autorizado.',
        'Definir medidas proporcionales ante incumplimientos y su evaluación contractual, sin sanciones arbitrarias ni exenciones generales de responsabilidad.',
      ],
    },
    {
      slug: 'autorizaciones',
      title: 'Modelos de autorizaciones',
      summary: 'Textos propuestos para separar decisiones sobre datos, comunicaciones e imagen. Esta página no es un formulario ni registra consentimiento.',
      sections: [
        {
          id: 'alcance-modelos',
          title: '1. Qué son estos modelos',
          paragraphs: [
            'Esta página reúne modelos públicos para revisión jurídica y posterior implementación. No es un formulario funcional: leerla, visitar Varsana, pagar o continuar navegando no registra ni demuestra una autorización. Cada elección debe solicitarse por un mecanismo verificable, con información suficiente y separado de finalidades opcionales.',
            'Varsana Eco Yoga Aldea es el nombre comercial. Antes de utilizar estos modelos se debe completar y acreditar la razón social, el NIT y el domicilio jurídico del responsable, todavía sujetos a verificación documental. Puedes pedir esa identificación y aclaraciones a contacto@varsana.com o al +57 3214538242. La política de privacidad amplía la información sobre datos, herramientas y derechos.',
          ],
        },
        {
          id: 'datos-contacto',
          title: '2. Modelo para atender una consulta',
          paragraphs: [
            'Texto propuesto: Autorizo, cuando sea legalmente exigible, el tratamiento de mi nombre, datos de contacto y contenido de la consulta para responderla, continuar su seguimiento y conservar los soportes necesarios de esa atención, según la política de privacidad que se me haya informado.',
            'Este bloque corresponde a la atención solicitada, no a promociones. Debe identificarse el canal utilizado y limitarse la información a lo necesario. Si no deseas usar el asistente con inteligencia artificial, puedes solicitar atención por contacto@varsana.com; no envíes datos sensibles innecesarios por chat.',
          ],
        },
        {
          id: 'datos-compra',
          title: '3. Modelo para compra o reserva',
          paragraphs: [
            'Texto propuesto: Autorizo, cuando sea legalmente exigible, el tratamiento de mis datos de identificación y contacto, del servicio, las fechas, los participantes y los soportes de la operación para gestionar la compra o reserva solicitada, verificar el pago, comunicar la confirmación y atender cambios y reclamaciones. Entiendo que se conservarán los datos que deban mantenerse por obligaciones legales.',
            'La información necesaria para gestionar la operación debe distinguirse de los datos opcionales, como el teléfono en la compra directa. Este bloque no autoriza publicidad, uso de imagen ni tratamiento indiscriminado de datos de acompañantes. Los datos de tarjeta se introducen en Bold, no en el chat ni en este modelo.',
          ],
        },
        {
          id: 'datos-voluntariado',
          title: '4. Modelo para postulación al voluntariado',
          paragraphs: [
            'Texto propuesto: Autorizo, cuando sea legalmente exigible, el tratamiento de los datos de mi postulación, incluidos contacto, edad, país, idiomas, fechas, habilidades, experiencia y motivación, para evaluar mi solicitud y coordinar una posible estancia. Entiendo que postularme no confirma una reserva y que el programa actual requiere tener al menos 18 años.',
            'Los enlaces y redes sociales que decida aportar son voluntarios y no habilitan una revisión de contenidos privados ni finalidades ajenas a la evaluación informada. Este bloque no incluye datos de salud, publicidad o imagen, que requieren decisiones separadas cuando proceda.',
          ],
        },
        {
          id: 'datos-salud',
          title: '5. Modelo separado para datos sensibles de salud',
          paragraphs: [
            'Texto propuesto: He sido informado de que los datos de salud son sensibles y de que responder es facultativo. Si elijo autorizarlos expresamente, permito tratar únicamente la información que decida facilitar para valorar el ajuste o la necesidad de cuidado concreta que solicito, con acceso limitado a quienes deban atenderla y durante el tiempo necesario conforme a la finalidad informada.',
            'La negativa a facilitar ese dato no condiciona el acceso por ese dato. Antes de solicitarlo se deben precisar la necesidad, la información concreta, las personas o roles autorizados y su conservación. No se propone una autorización general para diagnósticos, historias clínicas o cualquier uso futuro. Si una actividad tiene requisitos objetivos de seguridad, deben explicarse y revisarse de forma proporcional, sin convertir este bloque en una renuncia de derechos.',
            'El formulario de voluntariado existente debe revisarse para separar y acreditar esta elección. Esta página no afirma que esa captura específica ya esté implementada ni sustituye su revisión.',
          ],
        },
        {
          id: 'comunicaciones-comerciales',
          title: '6. Modelo opcional para comunicaciones comerciales',
          paragraphs: [
            'Texto propuesto: Si elijo expresamente recibir novedades y promociones de Varsana, autorizo el uso de los datos de contacto que seleccione para esa finalidad y por los canales que se me indiquen y que acepte. Puedo negarme o retirar esta autorización sin afectar una compra, consulta o postulación.',
            'La elección debe ser separada, voluntaria y no premarcada. Antes de activarla se deben definir los canales concretos y una forma sencilla de retirarla. Un correo de confirmación de reserva o un mensaje operativo no constituye publicidad autorizada ni justifica añadir a la persona a una lista comercial.',
          ],
        },
        {
          id: 'imagen-voz',
          title: '7. Modelo opcional para imagen y voz',
          paragraphs: [
            'Texto propuesto: Si acepto de manera específica, autorizo la captación y el uso de mi imagen o voz únicamente para la actividad, las piezas, los medios, el alcance y el periodo que se me describan antes de elegir. Puedo rechazar esta autorización sin perder el acceso al servicio por esa negativa.',
            'Antes de solicitar la elección se deben definir expresamente la actividad y fecha, si se captará imagen, voz o ambas, la finalidad, los medios de publicación, el alcance y la duración, además del procedimiento para solicitar el cese de usos futuros cuando proceda. Mientras esos elementos no se hayan concretado, este modelo no constituye un permiso listo para usar.',
            'No se propone una cesión ilimitada, perpetua o para cualquier campaña. Una autorización para una pieza no cubre usos distintos. La fotografía de un grupo o el ingreso a un evento no sustituyen una decisión individual válida; para menores se requiere la revisión adicional indicada a continuación.',
          ],
        },
        {
          id: 'menores',
          title: '8. Representación y derechos de menores',
          paragraphs: [
            'Cuando corresponda tratar datos o utilizar la imagen de una persona menor, deben verificarse la representación, la finalidad legítima y las autorizaciones aplicables, respetando el interés superior del menor y su participación según edad y madurez. El permiso de una persona adulta no elimina los derechos propios del menor.',
            'No se propone un formato universal que exija autorización notarial de ambos padres en toda visita. Las exigencias deben adecuarse a la actividad y a la situación jurídica concreta. Las decisiones de publicidad e imagen deben ser opcionales y separadas de los datos indispensables para organizar la visita.',
          ],
        },
        {
          id: 'registro-elecciones',
          title: '9. Registro verificable antes de usar los modelos',
          paragraphs: [
            'Estos modelos requieren implementar y revisar un mecanismo de captura. No basta con un enlace a esta página ni con una única casilla que agrupe toda finalidad. Debe poder demostrarse lo que cada persona eligió y la información que recibió, sin convertir el rechazo de opciones voluntarias en una barrera para el servicio.',
          ],
          items: [
            'Identificar al responsable y mostrar la finalidad y los datos correspondientes antes de la elección.',
            'Separar la gestión solicitada de salud, publicidad e imagen; no premarcar elecciones opcionales.',
            'Guardar evidencia de aceptación o rechazo por finalidad, fecha, canal y versión exacta del texto informado, con protección proporcional de esa evidencia.',
            'Permitir consultar la prueba y gestionar correcciones, revocatorias o supresiones cuando proceda.',
            'Registrar la representación cuando corresponda y evitar pedir documentos o datos que no sean necesarios.',
          ],
        },
        {
          id: 'derechos-contacto',
          title: '10. Consultas, revocación y límites',
          paragraphs: [
            'Puedes consultar el uso de tus datos, pedir prueba de autorización, conocer, actualizar o rectificar información, acceder gratuitamente y solicitar revocatoria o supresión cuando proceda, escribiendo a contacto@varsana.com o al +57 3214538242. También puedes acudir a la Superintendencia de Industria y Comercio en los casos y con los requisitos aplicables.',
            'La revocación o supresión puede tener límites cuando exista una obligación válida de conservación; debe explicarse la razón del tratamiento que continúe. Ningún modelo implica renunciar a reclamaciones, aceptar riesgos de cualquier naturaleza o consentir finalidades que no se hayan descrito. La sede de visita es Km28 vía Silvania–Granada, Granada, Cundinamarca, Colombia.',
          ],
        },
      ],
      reviewPoints: [
        'Completar y acreditar la identidad del responsable antes de utilizar cualquiera de los modelos para captar autorizaciones.',
        'Definir bases y finalidades de cada tratamiento y distinguir los datos necesarios de las elecciones opcionales, con lenguaje específico por canal.',
        'Implementar captura verificable de elección, fecha, canal y versión por finalidad; esta página pública no registra consentimiento.',
        'Revisar datos sensibles y consentimiento del formulario de voluntariado existente, separar la elección de salud y limitar destinatarios y conservación.',
        'Definir medios, alcance, finalidad, duración y gestión del cese de usos de imagen y voz antes de solicitar permisos concretos.',
        'Revisar representación, participación y protección reforzada de menores, así como el mecanismo para revocar publicidad y ejercer derechos.',
      ],
    },
  ],
  en: [
    {
      slug: 'politica-de-pagos-y-reservaciones',
      title: 'Payment and reservation policy',
      summary: 'How to purchase, confirm a booking, request changes and use credit, without limiting mandatory consumer rights.',
      sections: [
        {
          id: 'alcance-vigencia',
          title: '1. Scope and applicable conditions',
          paragraphs: [
            'This policy covers services offered under the trading name Varsana Eco Yoga Aldea. The service listing and confirmation must specify the date, participants, inclusions and price. Before booking, also read the terms and conditions and request the service provider’s legal identification through the official contact channel; it remains subject to documentary verification.',
            'These conditions are proposed for purchases made from the publication of this version onward. They do not replace the conditions of earlier purchases retroactively. Earlier purchases will be reviewed under the agreed conditions and applicable law; the 90-day commercial credit period described here does not reduce an existing right or benefit.',
          ],
        },
        {
          id: 'precios-cupos',
          title: '2. Total price, participants and availability',
          paragraphs: [
            'Prices are stated in Colombian pesos, COP. Before paying, you must be able to review the total, included items and any applicable charges. Ask before proceeding if an inclusion, exclusion or rate is unclear; you should not accept additional charges that were not disclosed and are not due under the law.',
            'Places are counted per person. A couple or group rate applies according to the number of participants and the listing’s conditions; its name does not turn a single place into two admissions. The total and selected number of attendees must match the purchase summary.',
            'Opening a form, checking availability or starting payment does not guarantee a confirmed place. Pending orders may expire internally and release availability if the purchase is not completed.',
          ],
        },
        {
          id: 'pago-confirmacion',
          title: '3. Direct purchases and payment confirmation',
          paragraphs: [
            'Events and day visits enabled for direct purchase require 100% payment through Bold. Booking confirmation depends on the server verifying an approved payment; the system sends confirmation to the email address provided. A return screen, bank debit or screenshot alone does not replace that verification. You do not need to send a WhatsApp screenshot to confirm a correctly approved purchase.',
            'If you see a debit but have no confirmation, do not pay again before contacting the team. Check your spam folder and provide the order reference, date, amount and purchase email to contacto@varsana.com or +57 3214538242. Do not send full card numbers, security codes or passwords.',
            'A payment requiring manual review, for example after an order expires, must be reconciled by the team before the service is confirmed. If the service cannot be provided, the appropriate resolution and refund will be arranged; a debit does not justify promising an unavailable place.',
          ],
        },
        {
          id: 'reservas-asistidas',
          title: '4. Accommodation, volunteering and groups',
          paragraphs: [
            'Accommodation and volunteering require a quotation or review and acceptance by the team. An inquiry, requested dates or volunteer application is not a confirmed booking. The team must communicate availability, financial conditions, included services and the confirmation process in writing before you accept the proposal.',
            'For groups of more than 10 people, coordinate directly with the team. Splitting one group booking into several orders does not change the total number of participants for change-request deadlines. Any specific condition must be disclosed and accepted before booking and cannot override mandatory rights.',
          ],
        },
        {
          id: 'cambios-fecha',
          title: '5. Changes requested by the purchaser',
          paragraphs: [
            'Request changes through the official contact channel, identifying your booking and preferred new date. For individual bookings or bookings of up to 10 people, the request must be received at least 3 calendar days before the booked date. For groups of more than 10 people, at least 15 calendar days are required. The date the request is received and the service date are compared using the Colombian calendar.',
            'Every change is subject to availability and written confirmation by the team; sending a request does not itself change the booking. If the new option costs more, you must pay the disclosed difference before confirmation. If it costs less, the difference remains as credit with the validity stated in this policy, unless a mandatory right requires another resolution.',
            'If no available date is suitable, you may request the commercial credit described below. This option is also reviewed for late requests, without promising an immediate move to a fully booked date.',
          ],
        },
        {
          id: 'cancelaciones-creditos',
          title: '6. Voluntary cancellation, no-shows and credit',
          paragraphs: [
            'If you cancel voluntarily or do not attend, the commercial alternative is credit for the amount paid for the unused service, without an automatic cash refund solely for that reason. You may ask the team to record the credit even after a no-show. This rule does not replace or restrict any applicable mandatory rights of withdrawal, payment reversal, statutory guarantee or other legal rights.',
            'Credit is valid for 90 calendar days from the originally booked service date, not from the cancellation request or a later rescheduling. You must arrange and take the replacement service within that period, subject to availability and written confirmation. The team must state the credit amount and expiry date in writing.',
            'Credit is applied to the current price of the replacement service: you pay any higher difference and retain any remainder if the price is lower, with the same original expiry date. Credit is not automatically converted into cash and successive changes do not restart its validity. This commercial benefit ends when its validity expires, without affecting outstanding legal obligations or rights that must be recognized.',
          ],
        },
        {
          id: 'cambios-varsana',
          title: '7. Cancellation or substantial change by Varsana',
          paragraphs: [
            'If Varsana cancels or substantially changes the booked service, you will be informed using the available contact details. You may choose an equivalent rescheduling that you accept or the corresponding refund for the service not provided. Credit will not be imposed as the only remedy, and silence will not be treated as acceptance of an alternative.',
            'Weather and environmental conditions may require safety adjustments. They do not provide a general exemption from liability or remove rights relating to an unprovided service or a substantial change. The team will explain the adjustment and the options applicable to your booking.',
          ],
        },
        {
          id: 'derechos-reembolsos',
          title: '8. Legal rights and refund handling',
          paragraphs: [
            'Eligibility for withdrawal, payment reversal, statutory guarantee and other protective mechanisms depends on the service, transaction and legal requirements. This policy does not state that these rights always apply or that tourism services are automatically excluded. You may request an express assessment under the right you invoke and approach the competent authorities where appropriate.',
            'Refunds are handled manually by the team; the website does not currently provide automatic refunds. The order, payment, reason and only the information necessary to return funds are checked. The team will explain the procedure and time limits applicable to the case and payment method, observing legal deadlines; no unverified bank processing or response time is promised here.',
          ],
        },
        {
          id: 'contacto-soportes',
          title: '9. Requests and supporting records',
          paragraphs: [
            'Write to contacto@varsana.com or contact +57 3214538242 for changes, credit, payment reconciliation or refunds. Provide the purchaser’s name, reference, booked date, number of participants and requested resolution. Keep the purchase summary, confirmation and communications from the team.',
            'The visitor location is Km28 vía Silvania–Granada, Granada, Cundinamarca, Colombia. Handling a request does not require waiving claims or leaving an identity document as security. If there is a disagreement about the purchase, request a review using the available records.',
          ],
        },
      ],
      reviewPoints: [
        'Verify the legal name, tax identification number, legal address and capacity of the provider receiving payments; align listings, receipts and terms with that identity.',
        'Legally validate the commercial periods of 3 and 15 calendar days and the 90-day credit, its expiry and its application to accommodation, groups and volunteering alongside specific conditions.',
        'Specify eligibility and procedures for withdrawal, payment reversal, statutory guarantee and refunds for each service and payment method, without blanket tourism exclusions.',
        'Define the manual reconciliation and refund process, internal ownership and communications with deadlines compliant with the law and providers.',
        'Keep evidence of the version disclosed and accepted for each purchase and review earlier purchases without replacing their conditions retroactively.',
      ],
    },
    {
      slug: 'politica-de-privacidad',
      title: 'Privacy and personal data policy',
      summary: 'What information is used to assist you, manage services and operate the website; which technologies are involved and how to exercise your rights.',
      sections: [
        {
          id: 'responsable-contacto',
          title: '1. Identification and privacy contact',
          paragraphs: [
            'Varsana Eco Yoga Aldea is the trading name used on this website. The legal name, tax identification number and legal address of the data controller remain subject to documentary verification. This must not be mistaken for an already verified legal identity. Before booking or supplying sensitive data, request the current identification through the official contact channel.',
            'Direct privacy inquiries to contacto@varsana.com or +57 3214538242. The visitor location is Km28 vía Silvania–Granada, Granada, Cundinamarca, Colombia; this visitor address does not by itself establish the controller’s legal address.',
          ],
        },
        {
          id: 'datos-recopilados',
          title: '2. Information received',
          paragraphs: [
            'The information depends on the channel and requested service. Provide only what is necessary and do not include third-party information without an appropriate justification and authorization. A phone number is optional for direct purchases, although it may be required to coordinate an application or another service that specifies this requirement.',
          ],
          items: [
            'Purchases and bookings: name, email, phone number if provided, service, participants, dates, order reference, amount and payment status.',
            'Contact and chat: contact details you share, message contents and background needed to continue assisting you.',
            'Volunteering: dates, age, country, languages, skills, experience, motivation and application answers; social media accounts and links are voluntary. Health information is optional and sensitive.',
            'Technical operation: access logs, browser and connection information, usage events and information needed to prevent abuse, diagnose faults and protect the service.',
          ],
        },
        {
          id: 'finalidades',
          title: '3. Purposes of use',
          paragraphs: [
            'Information is used to answer inquiries, assess applications, prepare quotations, coordinate dates and participants, process and reconcile payments, confirm services, handle changes and complaints and meet legal obligations. Technical records help maintain security and understand website performance.',
            'Confirmation emails and messages needed to deliver a service are operational communications, not a marketing subscription. Promotions require a separate optional choice where applicable; buying, visiting or chatting does not by itself authorize advertising or promotional use of your image.',
          ],
        },
        {
          id: 'autorizacion-datos-sensibles',
          title: '4. Authorization, health information and minors',
          paragraphs: [
            'Processing must have prior, express and informed authorization when required, or another basis provided by law. Publishing this policy does not demonstrate that authorization has been obtained. The templates on the authorizations page are proposals for review and do not record a choice merely by being read.',
            'Health information is sensitive: responding is optional and refusing to supply it does not condition access on that information. If you want to request an adjustment or flag a care need, share only essential information through an agreed channel and ask who will receive it and why. Do not send medical records or diagnoses through an open chat.',
            'Processing minors’ information must respect their best interests, rights and required authorizations, including their participation according to maturity. The current volunteering program is for people aged 18 or over. An adult’s authorization must not be used as blanket permission for any use of a minor’s information.',
          ],
        },
        {
          id: 'proveedores-destinatarios',
          title: '5. Tools and recipients',
          paragraphs: [
            'Operations use Cloudflare for the website, database and files; Bold for payment; Resend for transactional emails; and Opsroom for CRM, support and chat. The team also receives operational notifications through Telegram. Each tool receives information needed for its function, according to the configuration and agreements that must be verified.',
            'If you use the assistant, your messages and the context needed to respond may be sent to the artificial intelligence provider connected to that service. No unverified model, hosting country or commitment not to train on data is identified here. You can use the official email address to request assistance without supplying sensitive information to the assistant.',
            'Providers may process information outside Colombia. The list of processors, their roles, locations and international data transmission or transfer arrangements remains subject to documentary verification. Information may also be disclosed where required by law or a valid request from a competent authority.',
          ],
        },
        {
          id: 'cookies-almacenamiento',
          title: '6. Cookies, browser storage and external content',
          paragraphs: [
            'The website uses technologies for different functions. This describes their use and does not claim that a consent or preference panel currently exists. Browsing alone is not presented as acceptance of all cookies or processing. You can manage storage and permissions through your browser, although some preferences or functions may no longer persist.',
          ],
          items: [
            'The varsana_locale cookie stores your language preference.',
            'sessionStorage is used for the announcement state during the session.',
            'localStorage stores the volunteer application draft without the health field. On a shared device, you should clear the draft and website data when finished.',
            'The chat widget may retain identifiers or conversation state in the browser according to its operation and configuration.',
            'Umami records usage analytics and website events; technical logs are also used for security and diagnostics. No claim is made here that all this information is anonymous.',
            'Google Maps and YouTube may receive technical information and use their own technologies under their policies when their external content is loaded.',
          ],
        },
        {
          id: 'seguridad-pagos',
          title: '7. Security and payment information',
          paragraphs: [
            'Technical and organizational measures are applied to reduce risks of unauthorized access, loss or misuse. No system can guarantee absolute security. Avoid sharing unnecessary sensitive information in messages and notify the privacy contact if you detect misuse or an incident involving your information.',
            'Enter card details only in Bold’s payment interface. Passwords, full card numbers and security codes are not requested through chat, email or WhatsApp. An order reference, email and basic transaction details are initially sufficient to investigate a purchase; any additional verification must be relevant and proportionate.',
          ],
        },
        {
          id: 'conservacion',
          title: '8. Retention and deletion',
          paragraphs: [
            'Information will be retained according to the purpose for which it was obtained and applicable legal, accounting, complaint-handling and rights-protection obligations. No unsupported number of months or years is set here. The retention schedule by data type and deletion and backup procedures require validation.',
            'You may request deletion or withdraw authorization where applicable. If some information must be retained under a valid legal or contractual obligation, the reason will be explained and processing limited to what is necessary. Clearing browser storage does not by itself delete an order, application or conversation already sent to support systems.',
          ],
        },
        {
          id: 'derechos',
          title: '9. Your rights as a data subject',
          paragraphs: [
            'Under Colombia’s data protection framework and where applicable, you may exercise the following rights. You do not have to accept advertising or waive claims to exercise them.',
          ],
          items: [
            'Know, update and correct your personal information.',
            'Request proof of authorization, except where the law provides otherwise, and information about how your data has been used.',
            'Access personal information that has been processed free of charge under the legal conditions.',
            'Request withdrawal of authorization or deletion where applicable, subject to valid retention duties.',
            'Submit inquiries and complaints to the privacy contact and approach the Superintendencia de Industria y Comercio where appropriate and when applicable requirements have been met.',
          ],
        },
        {
          id: 'solicitudes-actualizaciones',
          title: '10. Requests and policy updates',
          paragraphs: [
            'Email contacto@varsana.com with the subject Privacy or contact +57 3214538242. Describe the right you want to exercise and information that helps locate your records, such as the purchase email or reference. Identity and representation will be verified proportionately; do not send complete identity documents before their necessity and a suitable channel have been explained.',
            'Inquiries and complaints must be handled within applicable legal time limits. The version and date of this policy identify changes. An update does not itself authorize a new purpose or replace any additional authorization that may be required. Request verified information about the controller and processing whenever you need it.',
          ],
        },
      ],
      reviewPoints: [
        'Verify the current controller’s legal name, tax identification number and legal address without assuming that identities in historical documents remain current.',
        'Inventory actual data and flows involving Cloudflare, Bold, Resend, Opsroom, Telegram, Umami and the AI provider; verify roles, subprocessors, contracts and international transmissions or transfers.',
        'Define a retention, access, deletion, backup and incident matrix for orders, contacts, chats and applications with verified legal grounds.',
        'Review the health field and general consent in the existing volunteering form; separate sensitive-data authorization and limit its recipients.',
        'Audit cookies, chat and Google Maps and YouTube content; determine and implement any prior controls or preferences required for the specific processing.',
        'Implement verifiable evidence of authorization by purpose and an inquiry and complaint procedure compliant with legal time limits.',
      ],
    },
    {
      slug: 'terminos-y-condiciones',
      title: 'Terms and conditions',
      summary: 'Conditions for using the website and booking Varsana services, including prior information, confirmation and complaint channels.',
      sections: [
        {
          id: 'identificacion',
          title: '1. Trading name and pending identification',
          paragraphs: [
            'The website presents services under the trading name Varsana Eco Yoga Aldea. The legal name, tax identification number and legal address of the person providing and contracting the services remain subject to documentary verification. The trading name does not replace that identification or by itself establish a particular legal entity.',
            'Before booking, request the current identification and applicable billing details from contacto@varsana.com or +57 3214538242. The visitor location is Km28 vía Silvania–Granada, Granada, Cundinamarca, Colombia; this location is not presented as an already verified legal address.',
          ],
        },
        {
          id: 'oferta-informacion',
          title: '2. Service information before booking',
          paragraphs: [
            'Each listing or quotation must describe the service, date or duration, participants, total price in COP, inclusions, exclusions and relevant specific conditions. Images and descriptions help explain the experience but do not replace the precise information in the offer you accept. Ask about any discrepancy before paying.',
            'The website distinguishes direct-purchase events and day visits from accommodation and volunteering coordinated with the team. Availability may change. An inquiry or open form is not a promise of a place or acceptance of a request.',
          ],
        },
        {
          id: 'contratacion',
          title: '3. Purchase process and acceptance',
          paragraphs: [
            'For direct-purchase events and day visits, check the date, number of people, rate and total before making 100% payment through Bold. The booking is confirmed when the server verifies an approved payment and confirmation is communicated to the registered email address. A WhatsApp screenshot is not required. If you are debited without confirmation, contact the team before paying again.',
            'Accommodation and volunteering require team review, quotation and acceptance, with conditions communicated in writing. Applying or requesting dates does not confirm a stay. Conditions requiring acceptance must be presented before booking; visiting the website or reading these pages does not by itself constitute contractual consent or authorization for any data processing.',
          ],
        },
        {
          id: 'participantes',
          title: '4. Participants, minors and volunteering',
          paragraphs: [
            'Provide accurate contact details and check that the booking includes all attendees. Places are per person and couple or group rates are interpreted according to the listing. A group organizer must communicate the conditions to participants without claiming authority to represent them that they do not have.',
            'Visits by minors require an accompanying responsible adult and documents and authorizations applicable to the situation. No universal requirement for notarized authorization from both parents is established here. The current volunteering program is for people aged 18 or over; tasks, contributions, shared living and the scope of the arrangement must be clarified before the stay is accepted.',
          ],
        },
        {
          id: 'pagos-cambios',
          title: '5. Payments, changes and refunds',
          paragraphs: [
            'The payment and reservation policy explains reconciliation, changes and credit. As a commercial condition for new purchases, change requests require at least 3 calendar days for bookings of up to 10 people and 15 calendar days for larger groups, always subject to availability and written confirmation.',
            'Commercial credit for voluntary cancellation or a no-show is valid for 90 calendar days from the originally booked date and does not mean an automatic refund. It does not limit applicable mandatory rights of withdrawal, payment reversal, statutory guarantee or other rights. If Varsana cancels or substantially changes the service, you may choose equivalent rescheduling or a refund for the service not provided; credit will not be imposed as the only option.',
            'Refunds are handled manually by the team, not automatically on the website. New conditions do not retroactively alter earlier purchases. Keep your confirmation and the version of the conditions disclosed when you purchased.',
          ],
        },
        {
          id: 'convivencia-seguridad',
          title: '6. Shared living, health and the natural setting',
          paragraphs: [
            'Visitor rules and reasonable safety instructions apply during your visit. Food is vegetarian, without meat, fish or eggs; disclose allergies without assuming a guarantee of no traces. Alcohol, drugs and tobacco may not be consumed on the premises.',
            'Yoga and wellbeing activities do not replace medical care or guarantee therapeutic outcomes. You may ask about an activity, state your limits and stop participating if needed. Explaining environmental risks and respecting safety decisions does not imply a general waiver of claims or exempt negligence or breach of obligations.',
            'Accommodation does not allow pets. Ask in advance for other services; access for assistance animals is handled under applicable regulations. Accommodation check-in starts at 15:00 and check-out must take place before 13:00.',
          ],
        },
        {
          id: 'uso-sitio-contenidos',
          title: '7. Website use and informational content',
          paragraphs: [
            'Use the website without impersonating others, attempting to access other people’s information, interfering with systems or submitting unlawful content. Do not enter full card numbers, security codes or passwords in contact forms or chat. Use Bold’s interface for payment.',
            'Text, photographs, designs and other content may be protected by intellectual property rights. Viewing them does not grant a general license to exploit them; request permission where required, respecting uses allowed by law. External maps, videos, payments and links are also subject to their providers’ conditions, without removing the service provider’s own obligations for the booked service.',
          ],
        },
        {
          id: 'chat-datos-disponibilidad',
          title: '8. Assistant, personal information and technical availability',
          paragraphs: [
            'The chat may use artificial intelligence and may make mistakes. To confirm a booking, refund or specific condition, rely on confirmation from the system or team as appropriate for the service. An informational assistant response does not by itself establish approved payment or guaranteed availability. If you find a contradiction with an accepted offer, request a review without losing your rights.',
            'The privacy policy describes data processing and the tools used. The public authorization templates do not capture consent when read. Technical interruptions may occur; they do not justify ignoring received payments or obligations for already booked services. If an error affects your purchase, keep the reference and contact the team.',
          ],
        },
        {
          id: 'reclamaciones-vigencia',
          title: '9. Complaints, applicable law and versions',
          paragraphs: [
            'For clarification or complaints, write to contacto@varsana.com or contact +57 3214538242 with the service, reference, facts and requested resolution. The case will be reviewed with supporting records under applicable Colombian law, including consumer and data protection rules where relevant.',
            'These terms do not require waiving access to the Superintendencia de Industria y Comercio or other competent authorities and do not impose a general limitation of liability. Changes will be identified by version and date and apply prospectively; they do not replace the conditions of an earlier purchase or create acceptance through silence. An inapplicable provision will not be interpreted to reduce mandatory rights.',
          ],
        },
      ],
      reviewPoints: [
        'Verify the contracting party’s identity and representation, tax identification number, legal address, billing and any required sector registrations or authorizations; do not publish unverified numbers.',
        'Review electronic contract formation, prior information and evidence of version-specific acceptance for direct purchases and assisted quotations.',
        'Determine the regime applicable to each service, including accommodation, wellbeing and volunteering, and review tasks, contributions and safety without assuming exemptions or legal relationships.',
        'Validate documents and authorizations for visits by minors and measures for accessibility and assistance animals.',
        'Align liability, commercial information, complaints and refund rules with mandatory rights and the conditions actually agreed.',
      ],
    },
    {
      slug: 'normas-de-visita',
      title: 'Visitor and community rules',
      summary: 'Practical agreements to care for people, the space and the environment during visits, activities, accommodation and volunteering.',
      sections: [
        {
          id: 'preparar-visita',
          title: '1. Prepare for your visit',
          paragraphs: [
            'Confirm your date, service and participants before travelling to Varsana Eco Yoga Aldea at Km28 vía Silvania–Granada, Granada, Cundinamarca, Colombia. Check the meeting point and instructions for your activity. A submitted request is not a confirmed booking.',
            'Bring clothing and footwear suitable for the setting and ask about any activity-specific equipment. If you need an accessibility adjustment or information to decide whether to participate, contact contacto@varsana.com or +57 3214538242 before visiting so that actual options can be reviewed.',
          ],
        },
        {
          id: 'respeto-convivencia',
          title: '2. Respect, quiet and shared spaces',
          paragraphs: [
            'Treat visitors, residents, volunteers and staff respectfully. Harassment, discrimination, threats and violence are not allowed. Respect privacy and community practices without imposing beliefs on others.',
            'Keep conversations and devices at a considerate volume and follow guidance on rest and shared spaces. Leave areas clean, return borrowed items and ask before entering private or working areas or spaces reserved for an activity.',
          ],
        },
        {
          id: 'alimentacion-sustancias',
          title: '3. Food and a substance-free space',
          paragraphs: [
            'Food on the premises is vegetarian, without meat, fish or eggs. Respect this approach when bringing or consuming food and discuss any particular needs with the team before visiting.',
            'Give advance notice of relevant allergies or dietary restrictions so options can be assessed. A trace-free kitchen is not guaranteed, and you should not assume every dish is suitable for a particular allergy. Share only essential health information through an agreed channel.',
            'Alcohol, drugs and tobacco may not be consumed on the premises. If you use prescribed medication, this rule does not replace your treatment; ask how to store it and meet your needs safely without sharing unnecessary clinical information.',
          ],
        },
        {
          id: 'naturaleza-seguridad',
          title: '4. Nature, trails and safety',
          paragraphs: [
            'Stay on designated trails and in permitted areas, protect plants and wildlife and do not leave waste. Do not light fires or handle tools, installations or equipment without authorization and instructions. Use water and energy responsibly.',
            'Terrain and weather may change activity conditions. Follow reasonable safety instructions and report risks or ask for help when needed. The team may adjust or suspend an activity for safety, explaining the appropriate alternatives.',
            'Acknowledging natural risks does not mean accepting every harm or waiving claims. Weather is not a general exemption from negligence or breach of obligations; substantial changes and unprovided services are reviewed under the payment policy and applicable rights.',
          ],
        },
        {
          id: 'yoga-bienestar',
          title: '5. Yoga, wellbeing and informed decisions',
          paragraphs: [
            'Ask about the content, intensity and conditions of each practice before participating. Respect your limits, tell the facilitator what adjustment you need and stop if you feel unwell. If you have medical questions about an activity, consult a healthcare professional.',
            'Yoga and wellbeing experiences do not replace diagnosis, treatment or emergency care, and medical outcomes are not guaranteed. Participation is not a general waiver of rights or authorization to use health information or images. You may choose not to take part in a practice; any booking consequences are reviewed under the agreed conditions and the law.',
          ],
        },
        {
          id: 'menores-voluntariado',
          title: '6. Minors and volunteer participants',
          paragraphs: [
            'Minors must be accompanied by a responsible adult, with supervision appropriate to the setting and activity. Ask which documents and authorizations apply to your situation; notarized authorization from both parents is not universally required.',
            'The current volunteering program is for adults aged 18 or over. The team must accept the application before travel. Tasks, shared living, contributions and stay conditions are agreed in advance; do not assume a place or task is assigned merely because you completed the form.',
          ],
        },
        {
          id: 'hospedaje-animales',
          title: '7. Accommodation and animals',
          paragraphs: [
            'Accommodation check-in starts at 15:00 and check-out must take place before 13:00. Coordinate any different needs with the team before arrival; requesting an exception does not mean it has been approved. Care for the room, bedding and shared spaces and report damage promptly.',
            'Accommodation does not allow pets. For other services, ask in advance whether you may bring a pet and under what conditions. Access for assistance animals will be handled under applicable regulations and is distinct from general permission for pets.',
          ],
        },
        {
          id: 'privacidad-pertenencias',
          title: '8. Photographs, belongings and identity documents',
          paragraphs: [
            'Ask permission before photographing, recording or publishing content in which other people are identifiable, especially minors. Respect refusals and private spaces. Visiting does not by itself authorize Varsana or third parties to use your image or voice for advertising.',
            'Take care of your belongings and report any loss or incident to the team. This recommendation is not a blanket exclusion of liability for property. Identity documents must not be retained as security; any necessary verification must have a legitimate purpose and proportionate data handling.',
          ],
        },
        {
          id: 'incidentes-medidas',
          title: '9. Questions, incidents and community measures',
          paragraphs: [
            'If an incident occurs, notify the team on site and seek assistance appropriate to the urgency. For inquiries and follow-up, use contacto@varsana.com or +57 3214538242. This contact channel is not presented as a medical emergency line and does not replace public emergency services.',
            'If conduct puts people or the premises at risk, the team may ask for it to stop and take proportionate protective measures, including ending participation when necessary. Reasons must be explained and contractual effects and applicable rights reviewed; these rules do not authorize arbitrary fines, retention of documents or automatic loss of all rights to complain.',
          ],
        },
      ],
      reviewPoints: [
        'Validate rules against actual operations and document reasonable accessibility adjustments and the legal treatment of assistance animals.',
        'Specify activity-specific risk, incident and emergency procedures without promising unverified insurance or capabilities.',
        'Review supervision, documents and authorizations for minors according to the activity and representation situation, without unsupported blanket formalities.',
        'Align food, allergies, use of health information and safety measures with verifiable procedures and authorized personnel.',
        'Define proportionate measures for breaches and their contractual assessment, without arbitrary penalties or general liability exemptions.',
      ],
    },
    {
      slug: 'autorizaciones',
      title: 'Authorization templates',
      summary: 'Proposed wording to separate choices about data, communications and images. This page is not a form and does not record consent.',
      sections: [
        {
          id: 'alcance-modelos',
          title: '1. What these templates are',
          paragraphs: [
            'This page contains public templates for legal review and later implementation. It is not a functional form: reading it, visiting Varsana, paying or continuing to browse does not record or demonstrate authorization. Each choice must be requested through a verifiable mechanism with sufficient information and separately from optional purposes.',
            'Varsana Eco Yoga Aldea is the trading name. Before these templates are used, the controller’s legal name, tax identification number and legal address must be completed and verified; they remain subject to documentary verification. Request that identification and clarification at contacto@varsana.com or +57 3214538242. The privacy policy provides further information about data, tools and rights.',
          ],
        },
        {
          id: 'datos-contacto',
          title: '2. Template for handling an inquiry',
          paragraphs: [
            'Proposed wording: Where legally required, I authorize processing of my name, contact details and inquiry contents to answer it, continue its follow-up and keep the necessary records of that assistance, under the privacy policy disclosed to me.',
            'This block covers the requested assistance, not promotions. The channel used must be identified and information limited to what is necessary. If you do not want to use the AI assistant, you may request assistance at contacto@varsana.com; do not send unnecessary sensitive information through chat.',
          ],
        },
        {
          id: 'datos-compra',
          title: '3. Template for a purchase or booking',
          paragraphs: [
            'Proposed wording: Where legally required, I authorize processing of my identification and contact details, service, dates, participants and transaction records to manage the requested purchase or booking, verify payment, communicate confirmation and handle changes and complaints. I understand that information subject to legal retention obligations will be kept.',
            'Information needed to manage the transaction must be distinguished from optional information, such as a phone number for a direct purchase. This block does not authorize advertising, use of images or indiscriminate processing of companions’ information. Card details are entered in Bold, not in chat or this template.',
          ],
        },
        {
          id: 'datos-voluntariado',
          title: '4. Template for a volunteer application',
          paragraphs: [
            'Proposed wording: Where legally required, I authorize processing of my application information, including contact details, age, country, languages, dates, skills, experience and motivation, to assess my request and coordinate a possible stay. I understand that applying does not confirm a booking and that the current program requires applicants to be at least 18.',
            'Links and social media accounts I choose to provide are voluntary and do not authorize review of private content or purposes unrelated to the disclosed assessment. This block does not include health information, advertising or images, which require separate decisions where applicable.',
          ],
        },
        {
          id: 'datos-salud',
          title: '5. Separate template for sensitive health information',
          paragraphs: [
            'Proposed wording: I have been informed that health information is sensitive and responding is optional. If I expressly choose to authorize it, I allow processing only of the information I decide to provide to assess the particular adjustment or care need I request, with access limited to those who must address it and for the time needed for the disclosed purpose.',
            'Refusing to supply that information does not condition access on that information. Before requesting it, the need, precise information, authorized people or roles and retention must be specified. This is not a general authorization for diagnoses, medical records or any future use. If an activity has objective safety requirements, they must be explained and reviewed proportionately, without turning this block into a waiver of rights.',
            'The existing volunteering form must be reviewed to separate and evidence this choice. This page does not claim that this specific consent capture is already implemented or replace that review.',
          ],
        },
        {
          id: 'comunicaciones-comerciales',
          title: '6. Optional template for marketing communications',
          paragraphs: [
            'Proposed wording: If I expressly choose to receive Varsana news and promotions, I authorize use of the contact details I select for that purpose and through the channels disclosed to me and accepted by me. I may refuse or withdraw this authorization without affecting a purchase, inquiry or application.',
            'The choice must be separate, voluntary and not preselected. Specific channels and a simple withdrawal method must be defined before activation. A booking confirmation email or operational message is not authorized advertising and does not justify adding someone to a marketing list.',
          ],
        },
        {
          id: 'imagen-voz',
          title: '7. Optional template for image and voice',
          paragraphs: [
            'Proposed wording: If I specifically agree, I authorize capture and use of my image or voice only for the activity, materials, media, scope and period described to me before choosing. I may refuse this authorization without losing access to the service because of that refusal.',
            'Before requesting a choice, the activity and date, whether image, voice or both will be captured, purpose, publication media, scope and duration must be expressly defined, together with the process for requesting an end to future uses where applicable. Until those elements are specified, this template is not a ready-to-use permission.',
            'No unlimited, perpetual permission or authorization for any campaign is proposed. Authorization for one item does not cover different uses. A group photograph or event admission does not replace a valid individual choice; minors require the additional review described below.',
          ],
        },
        {
          id: 'menores',
          title: '8. Representation and minors’ rights',
          paragraphs: [
            'Where a minor’s information is processed or their image used, representation, the legitimate purpose and applicable authorizations must be verified, respecting the minor’s best interests and participation according to age and maturity. An adult’s permission does not remove the minor’s own rights.',
            'No universal form requiring notarized authorization from both parents for every visit is proposed. Requirements must fit the activity and specific legal situation. Advertising and image choices must be optional and separate from information essential to organizing the visit.',
          ],
        },
        {
          id: 'registro-elecciones',
          title: '9. Verifiable records before using the templates',
          paragraphs: [
            'These templates require implementation and review of a capture mechanism. A link to this page or a single checkbox bundling every purpose is not sufficient. It must be possible to demonstrate what each person chose and what information they received, without making refusal of optional choices a barrier to the service.',
          ],
          items: [
            'Identify the controller and show the relevant purpose and information before the choice.',
            'Separate the requested service management from health, advertising and images; do not preselect optional choices.',
            'Keep evidence of acceptance or refusal by purpose, date, channel and the exact disclosed text version, protecting that evidence proportionately.',
            'Allow access to proof and handling of corrections, withdrawals or deletion where applicable.',
            'Record representation when applicable and avoid requesting unnecessary documents or information.',
          ],
        },
        {
          id: 'derechos-contacto',
          title: '10. Inquiries, withdrawal and limits',
          paragraphs: [
            'You may ask about use of your data, request proof of authorization, know, update or correct information, access it free of charge and request withdrawal or deletion where applicable, by writing to contacto@varsana.com or contacting +57 3214538242. You may also approach the Superintendencia de Industria y Comercio in applicable cases and subject to the relevant requirements.',
            'Withdrawal or deletion may be limited by a valid retention obligation; the reason for any continuing processing must be explained. No template requires waiving claims, accepting risks of any kind or consenting to undisclosed purposes. The visitor location is Km28 vía Silvania–Granada, Granada, Cundinamarca, Colombia.',
          ],
        },
      ],
      reviewPoints: [
        'Complete and verify the controller’s identity before using any template to obtain authorization.',
        'Define the basis and purposes of each processing operation and distinguish necessary data from optional choices, using channel-specific language.',
        'Implement verifiable capture of choice, date, channel and version by purpose; this public page does not record consent.',
        'Review sensitive information and consent in the existing volunteering form, separate the health choice and limit recipients and retention.',
        'Define media, scope, purpose, duration and handling of requests to end use of image and voice before requesting specific permissions.',
        'Review representation, participation and enhanced protection of minors, and the mechanism to withdraw marketing authorization and exercise rights.',
      ],
    },
  ],
};

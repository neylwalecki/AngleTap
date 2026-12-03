# Privacidad en AngleTap

[English](PRIVACY.md) · [Português (Brasil)](PRIVACY.pt-BR.md)

AngleTap te ayuda a redactar comentarios en X y LinkedIn. En Preferencias eliges si quieres activar las solicitudes a OpenAI con tu propia clave. La extensión no utiliza cuentas de AngleTap, analítica ni servidores del desarrollador.

- **Al abrir un editor**, la extensión identifica la publicación y coloca el botón junto al borrador. Al abrir el panel de ideas o generar otra ronda, envía a OpenAI el texto de la publicación, el identificador de autor disponible, el borrador, tus indicaciones, las preferencias de escritura e idioma y las sugerencias anteriores de ese editor.
- **Las fotos y respuestas son opcionales.** Puedes permitir el envío de las URL de fotos públicas compatibles y hasta tres respuestas cercanas. Puedes desmarcarlas para una nueva ronda. Los vídeos quedan fuera de la solicitud.
- **La búsqueda web** puede utilizar la publicación, el autor, las indicaciones y las fotos permitidas. OpenAI puede usar sus proveedores de búsqueda. Los resultados citados se pueden reutilizar al refinar el mismo post en ese editor. La opción predeterminada es buscar solo cuando lo pidas.
- **El dictado** utiliza el micrófono cuando lo solicitas. Puedes cancelar la grabación antes del envío. Al elegir finalizar y transcribir, se envía el audio a OpenAI. Puedes editar la transcripción.
- **Al elegir una idea**, solo se inserta el comentario en el borrador del sitio. Tú decides cuándo publicarlo.

La clave se guarda en IndexedDB en el perfil de Chrome de la extensión y se envía a OpenAI por HTTPS para autenticar las solicitudes. Una persona con acceso al perfil podría recuperarla. Las preferencias y los ejemplos de escritura se guardan localmente. Las sugerencias y la investigación se conservan en memoria mientras existe el editor. La red social gestiona sus propios borradores.

Puedes sustituir la clave, borrar tus ejemplos, limitar los datos opcionales o desactivar las solicitudes en Preferencias. Desinstalar AngleTap elimina sus datos locales. Puedes revocar la clave desde tu cuenta de OpenAI. AngleTap solicita `store: false` en la API Responses. OpenAI aplica sus propias condiciones de tratamiento y conservación. [Controles de datos de la API](https://platform.openai.com/docs/guides/your-data)

El desarrollador utiliza estos datos únicamente para las funciones descritas. No vende los datos ni los utiliza para publicidad o decisiones crediticias. Puedes contactar con el responsable a través del repositorio de AngleTap en GitHub. Evita compartir claves, grabaciones o borradores privados en incidencias públicas.

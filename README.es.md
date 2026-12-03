# AngleTap

[English](README.md) · [Português (Brasil)](README.pt-BR.md) · Español

Encuentra tu manera de participar en una conversación en X o LinkedIn. Abre AngleTap junto a una publicación para ver ideas de respuestas, citas o comentarios. Escribe o dicta una indicación, elige una sugerencia y edítala en el borrador de la propia red.

![Dos respuestas en inglés a una publicación sobre rodar con una lámpara, a partir de una indicación en español](docs/images/reply-es.png)

## Instalar en Chrome

1. Descarga el repositorio desde **Code → Download ZIP** y extrae el contenido en una carpeta que vayas a conservar.
2. Abre `chrome://extensions` en Chrome para ordenador, versión 116 o posterior. Activa el **Modo de desarrollador**, pulsa **Cargar extensión sin empaquetar** y selecciona la carpeta **extension** del proyecto extraído.
3. Abre las **Preferencias** de AngleTap. Pega tu [clave de API de OpenAI](https://platform.openai.com/api-keys), pulsa **Guardar clave**, revisa los datos que se envían, activa las solicitudes y guarda las preferencias. OpenAI factura el uso de la API a tu cuenta.
4. Actualiza las pestañas abiertas de X o LinkedIn. Abre el editor de respuestas, citas o comentarios y pulsa **AngleTap**. La idea elegida se inserta donde está el cursor o reemplaza el texto seleccionado. **Deshacer la última inserción** revierte ese cambio. Tú decides cuándo publicar.

| Abre AngleTap junto a Responder | Elige una idea para insertarla en el cursor |
| --- | --- |
| [![Abre AngleTap junto a Responder](docs/images/launcher-es.png)](docs/images/launcher-es.png) | [![Elige una idea para insertarla en el cursor](docs/images/draft-es.png)](docs/images/draft-es.png) |

## Comentar con tu propia voz

- La interfaz está disponible en español, inglés y portugués de Brasil. En **Auto**, las sugerencias siguen el idioma de la publicación. Puedes dictar en español y recibir respuestas en inglés, o elegir el idioma de salida.
- Pulsa **Dictar**, permite el acceso al micrófono cuando Chrome lo solicite y finaliza la grabación. Revisa la transcripción antes de generar más ideas. Guarda preferencias y ejemplos en **Tu voz** para futuras publicaciones.
- Abre **Referencia** para comprobar el texto, las fotos permitidas y los comentarios visibles. Los vídeos quedan fuera de la solicitud. La búsqueda web empieza en **Solo cuando lo pida**. Después de una búsqueda, pide «hazlo más corto» en el mismo editor para reutilizar las fuentes. Los enlaces aparecen junto a las sugerencias.
- El icono de la barra de herramientas abre las Preferencias. Usa **Alt/Option + Shift + A** en el editor o cambia el atajo en `chrome://extensions/shortcuts`.

## Privacidad y desarrollo

La extensión se comunica directamente con OpenAI. La clave se guarda en este perfil de Chrome y se envía a OpenAI para autenticar las solicitudes. Consulta la [política de privacidad](PRIVACY.es.md). Si usabas el antiguo asistente de Python, introduce tu clave una vez en las Preferencias.

Ejecuta `node --test tests/*.test.cjs` y `node tests/browser_check.cjs` desde la carpeta del proyecto. Las pruebas usan Chrome o Chromium, perfiles temporales y respuestas simuladas de la API. Si hace falta, indica el ejecutable con `ANGLETAP_CHROME`.

[Especificación en inglés](docs/SPEC.md) · [Licencia MIT](LICENSE)

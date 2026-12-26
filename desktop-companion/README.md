# LiLuc Avisos · Pruebas 0.1.0

Complemento de escritorio independiente para **macOS y Windows**. Abre exclusivamente el Centro de control de LiLuc en la rama publicada de pruebas. Utiliza el chat existente, sin crear una segunda base de datos, sin crear un registro local adicional de mensajes y sin acceder a otras aplicaciones. Es necesario iniciar sesión en LiLuc la primera vez. La sesión web se conserva en un perfil propio.

## Prueba visual

1. Abre LiLuc Avisos y entra como administrador.
2. En el menú LiLuc Avisos selecciona **Probar aviso azul**. Esto genera una demostración local, no envía mensajes.
3. Deja LiLuc Avisos abierto y pasa a otra ventana, o minimízalo. Envía un mensaje desde un operario en otro dispositivo.
4. Comprueba que aparece una tarjeta azul; **Ver chat** lleva a la conversación. **Ahora no** oculta el aviso sin marcar el mensaje como leído.
5. Cerrar la ventana del centro mantiene el complemento abierto en segundo plano. Para volver, usa el icono del Dock (Mac) o de la bandeja del sistema (Windows). Para detenerlo por completo, elige **Salir de LiLuc Avisos**.

El complemento consulta el chat mediante la página autenticada existente; no sustituye los avisos push del sistema. Si el equipo está apagado, suspendido, bloqueado, desconectado, sin sesión válida o el complemento ha salido, no puede mostrar su propia ventana. Se conservan las notificaciones push de los móviles; una vez verificada la tarjeta, el usuario puede decidir si desactivar los duplicados externos del Mac/Windows en su instalación anterior. No se activará el inicio automático sin aprobación.

En tablets iPad/Android y móviles se usa la aplicación web de LiLuc, con diseño azul interno y avisos externos del sistema operativo.

## Desarrollo / empaquetado local

Requiere Node.js 24 y conexión a los registros oficiales de npm/Electron. En el equipo de destino, desde esta carpeta:

```sh
npm install
npm test
node build-icons.cjs
npm start
# Opcional: crear paquete para la arquitectura del equipo
npm run package:desktop
```

El ejecutable empaquetado de pruebas no está firmado con un certificado de distribución de LiLuc ni notarizado. Para distribución a operarios se requiere firma/notarización y pruebas reales en cada plataforma. No desactives Gatekeeper, SmartScreen ni otras protecciones. Si bloquean el paquete, utiliza la modalidad de desarrollo local con Node y Electron descargado desde su origen oficial o solicita un paquete firmado. La app de escritorio no sustituye los módulos móviles de cámara, GPS ni evidencias.

## Pruebas

`npm test`: identidad del aviso, origen de página permitido, datos mínimos, visibilidad en segundo plano, pausa, bloqueo y supresión de avisos descartados. Pruebas físicas de ventanas flotantes, suspensión/reactivación y acceso directo a chat pendientes en Mac y Windows.

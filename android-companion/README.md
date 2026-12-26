# LiLuc Avisos Android · Prueba 0.1.0

Complemento independiente de la PWA V64.6. Usa exclusivamente LiLuc-Pruebas, la clave pública de la PWA y la API de chat autenticada existente. No modifica la web, Mac, Windows, producción ni base de datos. No solicita acceso a otras notificaciones, servicios de accesibilidad ni GPS.

## Prueba en tablet
1. Descarga el APK de pruebas del artefacto de GitHub Actions. Es un APK firmado con clave de depuración, no una publicación oficial. No instalar si Android indica que el archivo es peligroso o no se reconoce su procedencia.
2. Abre LiLuc Avisos · Pruebas y desde ella concede el permiso de ventanas flotantes. Prueba el diseño mediante Probar aviso azul. En Android las ventanas sensibles pueden bloquear iconos flotantes.
3. Entra con la cuenta de ADMINISTRACIÓN de LiLuc Pruebas. Activa los avisos y autoriza la notificación de control.
4. Abre otra aplicación, mantén la tablet desbloqueada. Envía un chat desde el operario. El monitor consulta cada 15 segundos (más latencia de red); la alerta no incluye el cuerpo del mensaje. Ver chat abre el enlace ya existente con el identificador de conversación. Comprueba que Android lo entrega al navegador/PWA y, si pide sesión, entra con la misma cuenta.
5. Ahora no no marca leído y evita repetir el mismo contador mientras el monitor esté activo. Detener finaliza el monitor y descarta la sesión en memoria. Si el dispositivo se reinicia o Android detiene el servicio, abre y activa otra vez. El push de la PWA permanece como respaldo. No hay sonido adicional para evitar duplicarlo. La vibración opcional depende del hardware y de la configuración del dispositivo.

La primera versión usa un servicio en primer plano explícito y no almacena contraseñas ni tokens en disco. No usa FCM nativo; no consulta con pantalla bloqueada. Permite mostrar el aviso sobre ventanas compatibles, no sobre todas las pantallas del sistema. Android puede restringir o detener el servicio, y existe la posibilidad de que coincidan el aviso nativo del navegador y el aviso azul. Si la web está abierta, el mismo mensaje puede aparecer dentro y fuera de la web. No se suprimen notificaciones existentes. La API solo consulta pares y prioridad, no envía ni marca mensajes como leídos. No solicita cambios en No interrumpir.

## Compilación
Java 17, Android SDK 35, Gradle 8.9, Android Gradle Plugin 8.7.3. Ejecutar `gradle :app:assembleDebug` desde android-companion. La firma de debug del runner es temporal; para futuras actualizaciones deberá establecerse una clave de firma de pruebas persistente. No usar la firma debug en producción.

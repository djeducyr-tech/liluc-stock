# LiLuc Professional — evidencias obligatorias (preparación)
Entorno exclusivo LiLuc-Pruebas / prueba-operarios; MAIN intacta.
Base operativa: liluc-professional-31-agenda-limpia.html (a5d9748d34667ca7793964d3a85a9284e381f490).
Estado 20/12/2026: migración aplicada exclusivamente en LiLuc-Pruebas, tras copia actualizada y comprobación de lectura del archivo en Mac. Interfaz profesional disponible en prueba-operarios; MAIN intacta.

- Cada parte de trabajo necesita al menos una foto antes, durante y después (máximo cuatro por fase) y un vídeo (máximo 50 segundos, 50 MiB).
- Los avisos cliente no localizado sin ejecución se registran en el historial sin exigir parte ficticio.
- Almacenamiento privado existente job-report-media, enlaces firmados durante cinco minutos. Autor y fecha de cada registro provienen del servidor.
- Las evidencias nuevas se vinculan al parte específico y son de solo lectura para el administrador y el operario actualmente asignado; el autor puede añadir solo a su propio parte abierto. No permite sustituir o borrar evidencias desde el cliente.
- El servidor comprueba la existencia, carpeta, propietario, MIME y tamaño de los objetos de Storage, fases y límites. No se inspeccionan los bytes del vídeo en servidor; la duración se lee en el navegador y se valida el valor declarado en SQL.
- La interfaz solicita JPG, PNG, WEBP, MP4, MOV o WEBM; la compatibilidad de reproducción depende del dispositivo. Usa tus-js-client 4.3.1 para subir archivos grandes por partes, con alternativa estándar si no está disponible.
- El cierre de un parte exige las cuatro fases; el cambio de un servicio a finalizado exige todos sus partes cerrados y completos. Servicios ya cerrados anteriores a la migración no se alteran retroactivamente.
- Los objetos almacenados pero no registrados por error de conexión no se cuentan como evidencia; se requiere gestión posterior de huérfanos. El aviso de éxito solo se muestra tras el registro en base de datos.
- No se añaden notificaciones push en este cambio.

## Verificación
Pruebas simuladas de agenda, llegada, historial, subida de las cuatro fases, bloqueo previo al cierre y consulta de administrador: superadas. Sintaxis de todos los scripts: verificada.
Activación: migración registrada como liluc_work_evidence_required. Pruebas SQL con identidades de administrador y operario en una transacción revertida: bloqueo de cierre sin evidencias, de registro sin objeto y de registro sobre servicio ajeno, y denegación de acceso anónimo; todas superadas. Se conservaron los 3 servicios, 2 intervenciones y 0 partes previos. RLS activa y sin nuevos avisos de seguridad de nivel warning; permanece la protección contra contraseñas filtradas desactivada. Respaldo comprobado por captura del Mac: 441 KB, lectura del archivo completa (sin restauración real).\n\nInterfaz candidata profesional: development/interfaz-profesional/liluc-professional-31-interfaz.html. Copia de acceso de prueba: liluc-professional-31-evidencias-pro.html. Ambos contienen el mismo HTML; no se ha sobrescrito la versión anterior. Pantalla de acceso validada en navegador. Pendiente: prueba E2E real con Ricardo, carga de fotografías y vídeo, consulta en administración, validación visual en todos los dispositivos y notificaciones push.\n\nImportante: los clientes antiguos no pueden finalizar un parte sin la nueva estructura de evidencias. Usar la nueva versión en el entorno de pruebas.

# LiLuc Professional — llegada y bitácora: preparación
Entorno exclusivo LiLuc-Pruebas / prueba-operarios. No aplicar a MAIN. 
Base conservada: liluc-professional-31-agenda-compacta.html (commit 8e96b96ad6944d0d28b46d501e62ddbea827a010).
Estado: migración aplicada y comprobada en LiLuc-Pruebas, 20/12/2026. Respaldo del usuario verificado por captura (428 KB; índice legible). Pruebas SQL con roles autenticados pasadas y revertidas. Pruebas en dispositivos pendientes. Notificaciones push NO activadas.

- La nueva interfaz conserva las tarjetas compactas y reserva la sirena para urgencias.
- Llegada manual con icono de ubicación, hora e identidad del servidor, estado en domicilio.
- Cliente no localizado requiere comentario. Notas e historial por servicio; acceso del trabajador actualmente asignado y administrador. No permite cambiar/borrar registros desde el cliente.
- No se registra GPS ni se envían notificaciones externas en esta fase. La oficina comprueba los datos al actualizar servicios. El cliente aún no tiene canal de notificación. Push requiere PWA, suscripciones, autorización, secretos VAPID, envío desde servidor y pruebas en dispositivos bloqueados.
- Los últimos 100 registros se muestran en el historial; se conservan todos en la tabla. Los partes digitales anteriores siguen sujetos a sus permisos originales; la nueva bitácora es independiente.
- Tras activar la estructura, los estados llegada y cliente no localizado se registran mediante intervención; la agenda anterior ya no podrá guardar directamente el cambio a cliente no localizado. Los trabajos con historial no se pueden eliminar mediante borrado directo; se conserva la trazabilidad.

## Activación y comprobación
1. Respaldo reciente de LiLuc-Pruebas: confirmado por captura.
2. Esquema aplicado únicamente en LiLuc-Pruebas: migración liluc_service_arrival_and_interventions.
3. Comprobaciones de RLS reales superadas con datos temporales revertidos; el aviso preexistente de protección de contraseñas filtradas permanece.
4. HTML promovido a un nuevo enlace de pruebas conservando el anterior.
5. Probar desde los dispositivos de oficina y Ricardo. Luego activar notificaciones reales.

## Comprobaciones locales
`node test-arrival.cjs` utiliza API y DOM simulados. No demuestra el funcionamiento real de RLS ni las notificaciones.

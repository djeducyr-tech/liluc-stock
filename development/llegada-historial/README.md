# LiLuc Professional — llegada y bitácora: preparación
Entorno exclusivo LiLuc-Pruebas / prueba-operarios. No aplicar a MAIN. 
Base conservada: liluc-professional-31-agenda-compacta.html (commit 8e96b96ad6944d0d28b46d501e62ddbea827a010).
Estado: código preparado; esquema NO aplicado; pruebas de navegador y base de datos reales PENDIENTES.

- La nueva interfaz conserva las tarjetas compactas y reserva la sirena para urgencias.
- Llegada manual con icono de ubicación, hora e identidad del servidor, estado en domicilio.
- Cliente no localizado requiere comentario. Notas e historial por servicio; acceso del trabajador actualmente asignado y administrador. No permite cambiar/borrar registros desde el cliente.
- No se registra GPS ni se envían notificaciones externas en esta fase. La oficina comprueba los datos al actualizar servicios. El cliente aún no tiene canal de notificación. Push requiere PWA, suscripciones, autorización, secretos VAPID, envío desde servidor y pruebas en dispositivos bloqueados.
- Los últimos 100 registros se muestran en el historial; se conservan todos en la tabla. Los partes digitales anteriores siguen sujetos a sus permisos originales; la nueva bitácora es independiente.
- Tras activar la estructura, los estados llegada y cliente no localizado se registran mediante intervención; la agenda anterior ya no podrá guardar directamente el cambio a cliente no localizado. Los trabajos con historial no se pueden eliminar mediante borrado directo; se conserva la trazabilidad.

## Antes de activar
1. Crear y verificar respaldo reciente de LiLuc-Pruebas (no de LiLuc original), incluidos los datos actualizados.
2. Revisar y aplicar llegada-historial.sql como migración únicamente en LiLuc-Pruebas.
3. Ejecutar pruebas de autorización reales (anónimo, trabajador asignado, otro trabajador, administrador, reasignación), identidad/hora, comentarios vacíos, errores, transacciones, duplicados y estados. Consultar asesores de Supabase.
4. Promover el HTML preparado a un nuevo enlace de pruebas solo tras verificar el backend. Mantener el HTML anterior para recuperación.
5. Probar desde los dispositivos de oficina y Ricardo. Luego activar notificaciones reales.

## Comprobaciones locales
`node test-arrival.cjs` utiliza API y DOM simulados. No demuestra el funcionamiento real de RLS ni las notificaciones.

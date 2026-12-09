# Nuestro espacio — Carlos & Tatiana

**Versión actual: 5.0.0 — Rediseño y panel inteligente**  
Aplicación web progresiva (PWA) de organización personal y familiar, en español.

Un espacio para leer, organizar el tiempo, administrar las finanzas del hogar y desarrollar hábitos, con perfiles independientes y herramientas compartidas.

## Funcionalidades

| Módulo | Descripción |
|---|---|
| Inicio | Agenda diaria, accesos rápidos, resumen semanal, lectura en curso y balance financiero bajo demanda. |
| Lecturas | Biblioteca, libros divididos en partes, diarios por capítulo o canto y diario de Don Quijote. |
| Tareas | Planificador personal con fechas, prioridades y categorías. |
| Calendario | Vistas mensual y semanal, eventos personales y compartidos, recurrencias. |
| En pareja | Tareas del hogar, compras y planes compartidos. |
| Finanzas | Ingresos, gastos, presupuestos, obligaciones y metas de ahorro en COP, personales o del hogar. |
| Hábitos | Metas diarias, historial, rachas, horas de estudio y mapa de constancia. |
| Recordatorios | Actividades próximas, avisos con la app activa y exportación .ics para calendarios externos. |
| Personal | Notas, objetivos, apariencia, accesos rápidos, instalación y centro de copias de seguridad. |

## Arquitectura y tecnologías

- Frontend: HTML, CSS y JavaScript puro, publicado en GitHub Pages mediante HTTPS.
- Backend: Supabase Auth y PostgreSQL, con políticas Row Level Security (RLS).
- Sincronización: Supabase Realtime Broadcast mediante canales privados y avisos sin contenido de registros; consultas posteriores autorizadas por RLS.
- PWA: manifiesto, iconos y service worker; requiere conexión para consultar y guardar datos.
- Respaldos: exportación JSON integral y restauración selectiva mediante RPC de PostgreSQL.
- Panel inteligente: cálculos locales basados en reglas, sin API de inteligencia artificial.

## V5.0 — Novedades e instalación

Actualización de presentación sobre V4.3. No requiere SQL ni cambios de RLS.
1. Descarga una copia integral de cada perfil y cierra todas las sesiones/ventanas antiguas.
2. Sube los archivos del ZIP de actualización, respetando sus carpetas. No subas copias personales ni la carpeta sql.
3. Después del despliegue HTTPS, usa Personal → Aplicación e instalación → Buscar actualización. Guarda, cierra todas las ventanas y abre de nuevo. Comprueba V5.0.0.
4. En Personal → Personaliza tu espacio elige tema claro/oscuro/automático y hasta cuatro accesos rápidos. Se guardan únicamente estas preferencias en localStorage, separadas por UID y ruta, no en la nube. La pantalla de acceso usa el tema del sistema.
5. Inicio muestra tareas vencidas y recordatorios de hoy (máximo cinco en el listado; todos en Recordatorios) y cumplimiento semanal hasta hoy, con minutos de hábitos programados de Estudio. Usa Actualizar para consultar de nuevo. Los vencimientos financieros son previstos, no pagos confirmados. No hay metas futuras en el denominador.
6. El balance del mes está oculto inicialmente. Elige Personal u Hogar y pulsa Consultar balance. Consulta solo ingresos/gastos del mes y ámbito elegidos; no incluye ahorros ni saldos bancarios. Se oculta al salir de Inicio, al cambiar ámbito o esconder la pestaña y se invalida al recibir un cambio de finanzas. Consulta manual, no se actualiza sola. Los datos financieros nunca se guardan en localStorage.
7. En móvil, usa la barra inferior; Más abre los módulos restantes. No hay cambios de almacenamiento, reglas de autenticación, RPC o service worker salvo la versión del caché de offline.
8. El panel reutiliza las consultas de Recordatorios y sus avisos Realtime. Entrar a Inicio puede generar consultas adicionales cuando antes los recordatorios no estaban activos; no añade polling de base de datos ni otra conexión Realtime. El balance manual añade consultas filtradas. Comprueba Usage de Supabase después del uso normal. El panel no usa IA ni servicios de pago. No se cambian las cuotas del proveedor.
9. Pruebas reales: tema y preferencias separados entre usuarios, navegación móvil y desktop, fechas y hábitos, balance personal/compartido, aviso de pérdida de conexión, Realtime, respaldos, módulos previos y PWA. Si algo falla, restaura archivos de V4.3; no hay migración de base de datos que revertir. No borres datos ni cambies políticas RLS.

Archivos de actualización: index.html, README.md, css/dashboard.css, js/dashboard.js, js/app.js, js/auth.js, js/reminders.js, js/pwa.js, sw.js. Los demás archivos quedan intactos.

## Privacidad y costos

- Los perfiles privados son independientes; los datos compartidos son accesibles para los miembros autorizados. El administrador de Supabase puede consultar los datos desde su consola.
- Nunca publicar respaldos JSON, contraseñas, claves secretas ni `service_role` en GitHub. La clave pública de conexión no sustituye las políticas RLS.
- Las copias integrales actuales no están cifradas. El service worker solo guarda la página pública de aviso sin conexión; no almacena los registros de Supabase en Cache Storage.
- El proyecto está diseñado para GitHub Pages y Supabase Free, sin contratar servicios adicionales. El uso de la base de datos, transferencia y Realtime está sujeto a las cuotas del proveedor. Revisar Usage en el panel de Supabase.

## Próximos pasos

Periodo de uso cotidiano de una semana antes de decidir nuevas funcionalidades. Registrar problemas, dificultades de navegación, mejoras deseadas y consumo en Supabase. Las versiones posteriores se definirán a partir de esa experiencia; ninguna de las propuestas futuras forma parte de la V5.0.

## Historial técnico de versiones anteriores

Las instrucciones de instalación y limitaciones que aparecen a continuación corresponden a versiones históricas. **No volver a ejecutar las migraciones anteriores en una instalación V5.0 que ya funciona.** Las mejoras posteriores pueden haber sustituido algunas limitaciones descritas en el historial.

<details>
<summary>Consultar documentación histórica (V4.3 y anteriores)</summary>

# V4.3 — Centro de copias de seguridad

## Instalación desde V4.2
1. Antes del cambio, exportar por separado los datos personales de Carlos y Tatiana, calendario, espacio compartido, finanzas privadas y compartidas, y hábitos. Guardar fuera de GitHub. Cerrar sesiones y pestañas anteriores.
2. Ejecutar únicamente `sql/08-respaldos.sql` en SQL Editor de Supabase. Resultado esperado: `ne43_restore` y `ne43_snapshot`, ambas con `security_definer = false`. No volver a ejecutar 01–07. El SQL es transaccional y no modifica registros existentes ni crea tablas. Añade permisos INSERT sobre ID de registros y end_date/logs de hábitos para recuperar registros faltantes. No concede permisos de escritura sobre owner_id, created_by ni revisión de las tablas independientes. Las funciones se ejecutan con los privilegios del usuario y mantienen RLS; se revoca EXECUTE a PUBLIC y anon. Verificar políticas y probar con las dos cuentas.
3. Subir `index.html`, `README.md`, `css/styles.css`, `js/auth.js`, `js/storage.js`, `js/pwa.js`, `js/backup-core.js`, `js/backup.js`, `sw.js` a sus rutas originales. No subir `sql/`, archivos ZIP ni copias JSON. No cambiar config.js ni borrar otros archivos.
4. Commit `V4.3 - Centro de copias de seguridad`. Tras despliegue HTTPS, buscar actualización de la PWA, cerrar ventanas y abrir. Verificar versión 4.3.0.

## Uso
- Personal > Centro de copias de seguridad > Abrir centro de respaldos. Descarga integral: guarda cambios pendientes y consulta una instantánea coherente de los datos autorizados en Supabase con una consulta RPC. Contiene biblioteca y diarios, tareas, notas, objetivos, Don Quijote, espacio compartido, eventos privados y compartidos, finanzas privadas y compartidas, hábitos e historial. Cada usuario debe descargar su propia copia. Los datos compartidos se incluyen en ambas copias.
- Archivo JSON en texto legible (no cifrado), sin contraseña, token ni clave de autenticación. Incluye UID y nombres, identificadores de registros y fechas. No subir a GitHub, enviar por correo sin protección ni guardar en dispositivos públicos. El archivo no se almacena en Supabase ni en la caché de la PWA. No es una copia de las cuentas de Auth, configuración, código, preferencias locales de notificaciones/Realtime ni calendarios externos. El tamaño mostrado es del archivo, no la cuota de base de datos.
- Examinar copia JSON: solo el formato integral v1 creado por esta versión, para el mismo UID. Los respaldos individuales anteriores siguen disponibles en sus módulos; no se importan con este centro. Valida estructura, pertenencia, IDs duplicados, diarios e historial de hábitos. Las restricciones restantes se verifican al ejecutar SQL. Límite de 10 MiB por archivo (usar respaldos individuales si se supera); Supabase puede aplicar otros límites de petición/tiempo.
- Seleccionar módulos (ninguno marcado por defecto), revisar cantidades en copia y nube, pulsar Descargar respaldo previo. Confirmar que la descarga existe. Marcar confirmación y pulsar Restaurar selección; se solicita una confirmación adicional. Se usa la revisión de la copia previa para impedir reemplazar datos personales que hayan cambiado desde entonces, incluso si el cambio afecta otro apartado personal. Si hay conflicto, descargar otra copia previa y volver a revisar.
- Biblioteca/diarios, tareas personales, notas/objetivos y Don Quijote: el apartado seleccionado se reemplaza completamente, incluso si la copia está vacía. Los apartados no seleccionados se conservan. Espacio compartido, calendario, finanzas y hábitos: solo se insertan registros faltantes conservando IDs; los que ya existen no se actualizan ni se borran. Los conflictos de unicidad (p. ej. presupuestos de mismo mes/categoría) se omiten. No hay fusión de historial de hábitos existentes; solo se recupera el historial de hábitos ausentes. Si el registro recuperado es compartido, el propietario/creador pasa a quien restaura; revisiones y fechas de creación/actualización se regeneran. Los datos compartidos recuperados son visibles para ambos; coordinar con la pareja. Los conteos son registros de la copia y nube, no un diff exacto; el resultado SQL informa insertados y omitidos.
- La operación SQL es una transacción: si una restricción genera un error, se revierte todo. Si se pierde la conexión y no se recibe respuesta, verificar el resultado en la nube antes de reintentar. Tras confirmación de éxito, pulsar Recargar datos. No usar otras pestañas durante la restauración. Los avisos Realtime de las tablas siguen activos y las recuperaciones pueden producir tráfico; no hay tareas periódicas nuevas.

## Pruebas recomendadas
Con registros ficticios: exportar ambos perfiles, examinar la copia propia, rechazar la del otro, rechazar un JSON mal formado, recuperar una tarea compartida eliminada sin alterar otras, repetir restauración y verificar que no duplique, restaurar solo una sección personal y confirmar que las demás no cambian, verificar la revisión si otra sesión cambia datos, recuperar un hábito eliminado con historial y probar finanzas/calendario de ambos ámbitos. Verificar la app móvil y los módulos previos. Revisar RLS como usuario autenticado (el administrador de SQL Editor no representa al usuario normal).

## Seguridad, límites y pruebas realizadas
No se crean servicios de pago ni tablas nuevas. Los RPC utilizan SECURITY INVOKER, RLS existente y permisos por columna. No se conceden privilegios administrativos. Los respaldos/recuperaciones consumen transferencia de datos y las inserciones generan avisos Realtime. La versión no promete cifrado, copias automáticas, recuperación de Auth, restauración completa de registros independientes que aún existan ni migración entre UIDs. Los backups antiguos no se modifican.

Se comprobaron sintaxis JavaScript, IDs y referencias HTML, validación y fusión selectiva de secciones con datos simulados. Chromium con cliente RPC simulado comprobó descarga, vista previa, controles de consentimiento y solicitud de restauración. No se ejecutó PostgreSQL real ni Supabase, ni se verificaron los permisos reales o la PWA instalada en los celulares. Para revertir el frontend, restaurar el commit V4.2; las funciones nuevas no se invocan desde V4.2. No eliminar datos al revertir.

---

# Historial de documentación anterior

# V4.2 — Centro de recordatorios (diciembre de 2026)

Actualización de V4.1 sin cambios SQL, sin funciones Edge, cron, servicios externos de push ni conexiones Realtime adicionales. Conserva las tablas, las políticas RLS, el manifiesto y todos los módulos. El centro es de solo lectura sobre las tablas existentes. No es un sistema de envío push con la aplicación cerrada.

## Instalar desde V4.1
1. Exporta respaldos privados de ambos perfiles, calendario, finanzas, hábitos y espacio compartido. Guarda los archivos fuera del repositorio. Cierra sesiones y ventanas antiguas.
2. Descomprime `actualizacion-nuestro-espacio-v4.2.zip` y sube los archivos a la raíz del repositorio conservando rutas. Reemplaza `index.html`, `README.md`, `css/styles.css`, `js/app.js`, `js/auth.js`, `js/realtime.js`, `js/pwa.js`, `sw.js`; añade `js/reminders-core.js` y `js/reminders.js`. No borres otros archivos. No hay SQL nuevo.
3. Commit: `V4.2 - Centro de recordatorios y avisos del dispositivo`. Espera el despliegue HTTPS. En la PWA busca actualización, guarda cambios, cierra todas sus ventanas y vuelve a abrir. Confirma versión 4.2.0.
4. Entra en Recordatorios. Pulsa Actualizar. Comprueba los datos de ambos perfiles usando registros ficticios.

## Uso y límites
- Tareas personales pendientes con fecha y tareas del hogar asignadas al perfil o a Ambos; planes en pareja pendientes. Se incluyen tareas/planes vencidos y próximos siete días. No se incluyen compras ni tareas sin fecha.
- Eventos de calendario: ocurrencias desde hoy hasta siete días adelante, incluidas recurrencias según V2.3. Obligaciones: vencimientos previstos dentro del intervalo; se ajusta el día al último día del mes según V2.4. No existe control de pago realizado; el aviso no representa deuda ni impago. Hábitos: únicamente los de hoy que todavía no cumplieron la meta.
- Los avisos del sistema son opcionales por perfil/navegador. Conceder permiso mediante el interruptor y probar el botón. El contenido es genérico, sin títulos, montos, datos personales ni notas. Se intenta como máximo un aviso general diario por perfil/navegador (pestañas simultáneas pueden competir); se evalúa en primer plano, aproximadamente cada minuto, con 15 minutos de anticipación. Eventos a su hora, hábitos a las 19:00, otros a las 09:00. Los horarios usan la zona local del dispositivo. La app no garantiza avisos en segundo plano o cerrada. La prueba manual no cuenta para el límite diario.
- El centro consulta solo columnas necesarias mediante el cliente autenticado existente; no modifica registros. Se consulta al entrar, activar avisos, volver al primer plano o reconectar, pulsar Actualizar, al cambiar el día y al recibir avisos Realtime de los módulos pertinentes. No hay polling de red por minuto ni canal adicional. Si Realtime se desactiva, pulsa Actualizar para obtener cambios; si una consulta falla se indica que la lista puede estar incompleta y no se emite aviso automático hasta recuperarla.
- Programar aviso: elige fecha/hora/anticipación, descarga un .ics, impórtalo al calendario elegido y confirma allí la alarma. Se exporta un evento independiente de 15 minutos, con título genérico por defecto. Si decides incluir el título real, ese contenido se compartirá con el calendario de destino. Las alarmas importadas no son compatibles con todos los calendarios; configura el aviso manualmente si hace falta. No se sincroniza después de exportar: debes editar o eliminar el evento externo si cambia la tarea; no importes el mismo aviso varias veces. No se exportan notas ni valores financieros.
- No se añaden datos privados a la caché de la PWA. El navegador guarda solo preferencias y fecha del último aviso por perfil; la lista se mantiene en memoria y se vacía al salir. Las notificaciones genéricas se intentan cerrar al salir. La autorización de las consultas sigue dependiendo de las políticas RLS instaladas previamente.
- No es una integración con Google Calendar ni Apple Calendar, ni concede permisos a esos servicios. El calendario receptor controla las alarmas, incluso con la PWA cerrada. No hay gasto adicional de servicios; las lecturas y avisos existentes siguen sujetos a cuotas Free.

## Pruebas y reversión
Se verificaron sintaxis JS, referencias HTML, cálculos de fechas y filtrado, generación y escape de ICS, incluyendo UTF-8 y fin de mes. El intento de prueba interactiva de Chromium no terminó; probar permisos, importación y privacidad con dos cuentas reales. No se ha conectado a Supabase ni desplegado en GitHub. Para revertir, restaura el código V4.1 desde GitHub, cierra clientes y comprueba el service worker; no se requiere reversión SQL.

---

# Historial de documentación V4.1 y anteriores

# Nuestro espacio V4.1 — Sincronización en tiempo real

Actualización sobre V4.0.0. No requiere plan de pago, nuevo proyecto, Edge Functions ni tablas de negocio nuevas. Mantiene la PWA y el modelo de autenticación existente.

## Instalación (en orden)

1. Exporta los respaldos de ambos perfiles y todos los módulos (incluidos los ámbitos privado y compartido de finanzas). Guarda fuera de GitHub. Cierra sesiones y ventanas instaladas de V4.0.
2. En Supabase SQL Editor, ejecuta únicamente `sql/07-realtime.sql`. Debe devolver cinco tablas, con tres operaciones por tabla (INSERT, UPDATE, DELETE). No ejecutes 01–06 otra vez. La migración es transaccional y se puede volver a ejecutar; no borra registros. Revisa que no haya errores antes de publicar.
3. En Realtime Settings, comprueba que Realtime esté habilitado y deshabilita **Allow public access to channels** (si este proyecto no utiliza otros canales públicos). No actives Postgres Changes/replicación para las tablas de negocio: esta versión usa Broadcast privado, no publicaciones de esas tablas.
4. Sube los archivos de la actualización respetando su estructura: `index.html`, `README.md`, `css/styles.css`, `sw.js`, `js/pwa.js`, `js/realtime.js`, `js/auth.js`, `js/app.js`, `js/storage.js`, `js/shared.js`, `js/calendar.js`, `js/finance.js`, `js/habits.js`. No subas `sql/` ni respaldos. Mantén `config.js` y los demás archivos existentes. Confirma que GitHub Pages despliegue el commit.
5. En la PWA, pulsa Buscar actualización. Cierra todas las ventanas/pestañas después de guardar, vuelve a abrir y comprueba V4.1.0. No hace falta reinstalar.
6. Inicia sesión en dos dispositivos con Carlos y Tatiana. Espera a que se indique sincronización en tiempo real activa. Crea, cambia y elimina un registro de prueba compartido con el módulo abierto en los dos dispositivos. Repite con calendario, finanzas y hábitos (hábitos son privados). Prueba el mismo usuario en dos dispositivos para la biblioteca y Don Quijote. Comprueba que la otra cuenta no vea datos privados.
7. Abre un formulario en un dispositivo y cambia un registro desde el otro. La consulta se aplaza hasta cerrar la edición. Si ambos editan el mismo registro, se conserva el control de revisiones anterior; no hay fusión automática. Prueba pérdida de conexión, regreso a primer plano, desactivar Automática y Consultar cambios. Si la interfaz indica error, utiliza la consulta manual; verifica también que el guardado sigue funcionando.

## Arquitectura y costos

- Una suscripción privada `ne41:user:<uid>` por sesión, usando la conexión Realtime del cliente Supabase. Se elimina al salir o desactivar Automática. La preferencia booleana se guarda localmente por dispositivo/ruta, no es un dato personal de la nube.
- Los triggers AFTER de PostgreSQL generan avisos mínimos con el nombre del módulo. Los privados se dirigen al propietario y los compartidos a los miembros autorizados de `couple_members`. No se difunden registros completos, IDs de registros, saldos, notas ni tokens. Las políticas SELECT originales siguen siendo la autoridad para la lectura efectiva.
- RLS de `realtime.messages`: políticas de recepción acotadas al UID; se restringe el prefijo de esta app incluso si hay otras políticas permisivas y se impide la emisión directa desde clientes. Los triggers usan SECURITY DEFINER, search_path vacío y no son ejecutables por los clientes. No se modifica RLS de los módulos. El administrador conserva sus privilegios.
- Se agrupan avisos en 300 ms. La consulta personal se protege por revisión y estado pendiente, incluso si la edición comienza durante la consulta. Los módulos independientes solo se consultan automáticamente cuando están abiertos. No se hacen consultas periódicas de datos: si un formulario bloquea una consulta, se comprueba localmente hasta poder continuar. Al volver al primer plano o restablecer la conexión se vuelve a consultar el estado, porque Broadcast no garantiza recuperar eventos perdidos.
- Si una consulta falla, no se hace un bucle de peticiones: se espera un aviso nuevo, una reconexión o la acción Consultar cambios. La interfaz distingue guardado y recepción automática. Las pestañas ocultas no lanzan nuevas consultas del coordinador, aunque el WebSocket puede seguir conectado. La PWA sigue sin cachear registros ni respuestas de Supabase.
- Free: 2 millones de mensajes mensuales, 200 conexiones simultáneas de pico, según https://supabase.com/docs/guides/realtime/pricing. Broadcast puede contar mensajes enviados y recibidos; los triggers siguen emitiendo avisos aunque se desactive la recepción local. Vigila Usage (mensajes, conexiones y egress). No hay ninguna integración de pago incorporada.
- Limitaciones: no hay edición offline, entrega garantizada, notificaciones push ni fusión colaborativa. Los cambios pueden demorarse mientras se edita. Para eliminar por completo la emisión de avisos del servidor, usa el SQL de reversión indicado abajo. Si el servicio no está disponible, los guardados no deben depender del aviso; el trigger captura errores y registra solo SQLSTATE. Un aviso perdido se recupera mediante consulta manual o al volver al primer plano.

## Diagnóstico y reversión

Si no se activa la sincronización, revisa que `07-realtime.sql` haya terminado con éxito, que Realtime esté habilitado, que el canal sea privado y que las dos cuentas usen V4.1.0. En Supabase consulta Realtime Reports y los logs de PostgreSQL; no compartas tokens ni contraseñas. La creación de particiones diarias de mensajes puede requerir primero una conexión WebSocket (consulta https://supabase.com/docs/guides/realtime/broadcast).

Para volver a V4.0, cierra sesiones, guarda respaldos y ejecuta `sql/07-realtime-rollback.sql` (solo elimina los triggers y políticas creados por V4.1). Revierte el commit de actualización en GitHub. No vuelvas a ejecutar migraciones de las versiones anteriores. No se borran registros.

## Verificación de esta entrega

Sintaxis de todos los JavaScript, referencias de HTML y manifiesto comprobadas. Pruebas Node con cliente simulado: canal privado, agrupación de mensajes, formularios abiertos, guardado pendiente, regreso al primer plano, modo manual, errores sin bucle, desconexión y carga de estado con control de revisión. No se ejecutó SQL contra Supabase ni se probó entrega WebSocket real, políticas RLS en servidor o instalación en dispositivos. Valida con registros de prueba antes de introducir datos sensibles.

---

# Documentación histórica V4.0 y anteriores

# Nuestro espacio · Carlos & Tatiana · V2.3

Calendario personal y compartido. Se conservan todos los módulos de V2.2.

## Actualizar desde V2.2

1. Guarda y exporta los respaldos personales de Carlos y Tatiana y el respaldo de En pareja. Cierra sesión y las pestañas antiguas. No publiques los JSON.
2. En Supabase, SQL Editor → New query, ejecuta una vez `sql/04-calendario.sql` completo. El resultado esperado es `calendar_events | true`. Comprueba que RLS está activo y la tabla inicialmente vacía. No vuelvas a ejecutar los SQL 01, 02 ni 03. Si hay error, no subas el frontend hasta resolverlo.
3. En GitHub sube `index.html`, `css/styles.css`, `js/app.js`, `js/auth.js`, los nuevos `js/calendar-core.js` y `js/calendar.js`, y `README.md`. No subas los SQL ni respaldos. No cambies `config.js`, `storage.js`, `shared.js`, `reading.js` ni `lecturas/quijote.html`. Conserva LICENSE.
4. Commit sugerido: `V2.3 - Calendario personal y compartido`. Comprueba Actions y recarga con Ctrl+F5. En móvil cierra la pestaña anterior y abre de nuevo.

## Calendario

- Mes y semana de lunes a domingo; selecciona una fecha para ver su agenda. En móvil se muestran cantidades por día, con detalles en la agenda inferior. Usa Hoy, las flechas y los filtros Personal/En pareja/Todo.
- Un evento puede ser de día completo o tener inicio y fin en la misma fecha (hora civil colombiana, sin conversión de zonas). No se admiten eventos nocturnos que crucen medianoche; divídelos en dos. Fechas admitidas: 1900–2100.
- Repeticiones diarias, semanales en el día de la fecha inicial, mensuales en el mismo número de día (se omiten meses sin ese día). Fecha final opcional, inclusiva. Para lunes y jueves crea dos series semanales. Editar o eliminar una serie afecta todas las ocurrencias; no hay excepciones individuales. La visibilidad no cambia después de crear un evento: para cambiarla, crea otro y elimina el anterior si corresponde.
- Las tareas privadas con fecha límite, las tareas del hogar y los planes con fecha aparecen automáticamente, sin duplicar registros. Por defecto se ocultan los completados. Se editan desde sus módulos originales. Las compras no aparecen. Los eventos propios no se convierten en tareas.
- Los eventos privados son visibles/editables solo por su dueño; ambos miembros pueden editar/borrar eventos compartidos. RLS protege el acceso; los permisos de columnas impiden cambiar owner_id o scope. El administrador de Supabase conserva acceso administrativo. Cada modificación utiliza una revisión para detectar cambios concurrentes; si hay conflicto, actualiza y reintenta.
- Actualiza al abrir el módulo o pulsa Actualizar para recibir cambios de otro dispositivo. No hay Realtime, avisos, integración externa ni recordatorios. El guardado de eventos es inmediato tras pulsar Guardar, no depende del guardado de los datos personales.
- El respaldo de eventos JSON se descarga desde Calendario y contiene todos los eventos visibles (privados propios y compartidos, sin duplicar tareas). Es independiente del respaldo personal y compartido. No existe importación automática de eventos en esta versión. No publiques los respaldos.

## Pruebas después del despliegue

1. Crea un evento ficticio privado con Carlos. Comprueba que Tatiana no lo vea; repite al revés. Prueba un evento compartido y verifica que ambos puedan editarlo.
2. Crea una tarea privada y un plan compartido con fecha; verifica que se reflejen en Calendario y no se dupliquen. Marca una tarea completada y prueba el filtro correspondiente.
3. Crea una rutina semanal, cambia de semana y comprueba que se repita. Prueba un evento mensual el día 31 y una repetición con fecha final. Edita y elimina series de prueba.
4. Abre el mismo evento compartido en dos dispositivos, edítalo primero en uno y luego intenta guardar desde el otro sin actualizar. El segundo cambio debe detectarse como conflicto. Actualiza para recuperar el registro actual.
5. Prueba el respaldo del calendario, la vista móvil, los libros y el módulo En pareja. Cierra sesión y confirma que no queden datos visibles del perfil anterior. El administrador puede verificar las políticas en Authentication y Table Editor. No uses datos sensibles hasta comprobar el acceso real.

## Estado de pruebas de desarrollo

Sintaxis de todos los JavaScript y referencias de IDs HTML verificadas. Pruebas de funciones de fechas, recurrencias y proyección de tareas; Chromium con DOM y cliente Supabase simulados: crear, editar, recurrencia semanal, filtros, conflicto, limpieza al cerrar sesión y ancho móvil. No se ejecutó SQL en PostgreSQL real, no se verificaron RLS ni autenticación real, no se desplegó en GitHub. La aplicación se basa en el ZIP V2.2 entregado, no en una inspección del repositorio publicado.

---

## Documentación histórica de V2.2 y anteriores

# Nuestro espacio · Carlos & Tatiana · V2.2

Diarios dinámicos para libros simples y divididos en partes. Se conserva el diario original de Don Quijote y el espacio compartido de V2.1.

## Actualizar desde V2.1

1. Desde cada perfil, guarda todos los cambios y descarga una copia personal JSON. Desde En pareja exporta también la copia compartida. No publiques respaldos.
2. Cierra sesión y todas las pestañas de la versión anterior en todos los dispositivos. No vuelvas a guardar desde una pestaña con V2.1: su formato no conserva las nuevas marcas y reflexiones.
3. Descomprime el ZIP de actualización y sube a la raíz del repositorio: `index.html`, `css/styles.css`, `js/app.js`, `js/auth.js`, `js/storage.js`, el nuevo `js/reading.js` y `README.md`. No reemplaces `js/config.js`, `js/shared.js` ni `lecturas/quijote.html`. No subas los SQL, los respaldos ni los ZIP. Mantén la licencia y los demás archivos.
4. No se requieren nuevas tablas, SQL, permisos, claves ni cambios en Supabase. Los diarios se guardan dentro del JSONB de `user_data`; la seguridad por usuario y el control de revisiones existentes se mantienen.
5. Comprueba que Actions finalice correctamente. Abre la página con Ctrl+F5; en celular cierra la pestaña antigua y abre la página de nuevo. En Lecturas cada libro debe tener «Abrir diario». No es necesario importar tu respaldo si los datos aparecen correctamente.

## Uso

- Desde Lecturas, abre el diario de un libro. Si tiene partes, elige una. Marca el número para alternar su estado leído/pendiente; cada página de la cuadrícula muestra hasta 35 unidades.
- Pulsa «Anotar» debajo del número para escribir una reflexión sobre esa unidad. Las notas se registran automáticamente y «Guardar ahora» fuerza el guardado. Comprueba el indicador «Guardado en la nube» antes de cerrar.
- Las notas generales son las mismas del formulario de edición del libro. El resumen para ChatGPT incluye las unidades leídas, la próxima pendiente de cada parte y las notas.
- Los libros anteriores tenían solamente un contador, por lo que se interpretan las primeras N unidades como leídas. Puedes corregir las marcas. Los libros con diario individual mantienen las selecciones exactas. Los botones rápidos +1/−1 marcan la primera unidad pendiente o desmarcan la última unidad leída. Cambiar el contador en el formulario aplica la misma regla.
- Cambiar el título, el autor o las notas generales conserva el detalle. Cambiar la unidad, el total o la estructura de partes de un libro que ya tiene detalle requiere confirmar que se borrarán las marcas y reflexiones por unidad de ese libro; exporta un respaldo antes. Se conservan las cantidades que indiques y las notas generales. El diario original de Don Quijote conserva su diseño, marcas y notas previas.
- Las copias nuevas usan formato version 3; la V2.2 puede importar copias de versiones 1, 2 y 3. No vuelvas a una versión anterior después de introducir notas por unidad: no reconoce el nuevo formato. La exportación personal no incluye registros compartidos.
- Máximo 10.000 caracteres por reflexión, 200.000 caracteres de reflexiones por parte (o libro simple), y 50.000 caracteres en notas generales. Continúan los límites de la biblioteca anterior. La sincronización usa guardado en la nube y recarga, no Realtime.

## Pruebas después del despliegue

1. Verifica los libros y notas previos de ambos perfiles, sin importar la copia si están correctos.
2. Abre la Divina Comedia (o añade un libro de prueba dividido). Marca cantos no consecutivos y cambia de parte. Comprueba el total.
3. Anota un canto, guarda, recarga y verifica que las notas persistan. Edita únicamente el título de un libro de prueba y comprueba que las marcas se conservan.
4. Crea un libro simple de 80 páginas, avanza hasta la segunda página de la cuadrícula y marca la página 40. Prueba el resumen y exporta una copia nueva.
5. Abre el diario de Don Quijote y el módulo En pareja; verifica que la información permanece intacta. Comprueba las tareas privadas.
6. Inicia sesión en otro dispositivo con la misma cuenta y recarga: confirma que los cambios aparecen. Desde la otra cuenta comprueba que no aparecen las notas privadas. Prueba con datos ficticios antes de confiar información importante.

## Pruebas de desarrollo

Sintaxis JavaScript, IDs HTML y pruebas interactivas de Chromium con HTML/CSS/JS cargados directamente y almacenamiento simulado: marcas no consecutivas, notas por unidad, progreso de partes, reconstrucción desde datos guardados, edición de título, incremento rápido, paginación, importación/exportación, diario de Don Quijote, entrada al módulo compartido y ancho móvil. No se ha conectado a Supabase real ni desplegado en GitHub; el entorno bloquea la navegación a un servidor local. Las pruebas de autenticación, RLS y sincronización reales se deben realizar en la página publicada.

---

## Historial: configuración de V2.1 (solo referencia)

No repitas la migración de V2.1 si ya está funcionando.

# Nuestro espacio · Carlos & Tatiana · V2.1
Actualización incremental de V2.0. Añade tareas del hogar, lista de compras y planes en pareja. Conserva datos personales y autenticación. No requiere crear otro proyecto Supabase.

## Actualización desde V2.0
1. Desde cada perfil descarga su respaldo personal JSON. Confirma que el estado indica guardado en la nube. No publiques los respaldos.
2. En Supabase, SQL Editor, crea una consulta nueva. Pega y ejecuta `sql/03-espacio-compartido.sql` completo **una sola vez**. Usa el mismo proyecto de V2.0. La transacción crea dos tablas, políticas y un disparador; no modifica `user_data`. La consulta final debe mostrar Carlos y Tatiana. El script comprueba que exista exactamente un perfil de cada nombre; confirma previamente que corresponden a las cuentas correctas. Si falla, revisa el error antes de reintentar. Si ya se ejecutó, no es necesario volver a ejecutarlo.
3. Table Editor: comprueba que `couple_members` contiene los dos UID correctos y `couple_items` empieza vacía. Verifica RLS en las dos tablas. No concedas permisos a anon ni añadas políticas públicas. Solo el administrador puede cambiar las membresías.
4. Sube a la raíz del repositorio `index.html`, `css/styles.css`, `js/app.js`, `js/auth.js`, `js/shared.js` y opcionalmente README.md. No cambies `js/config.js`, `js/storage.js` ni `lecturas/quijote.html`. Si utilizas el ZIP completo, contiene también estos archivos V2.0 sin cambios. No subas los SQL, el ZIP ni los respaldos personales. Conserva la licencia. No necesitas cambiar las Redirect URLs ni volver a crear usuarios.
5. Comprueba Actions > pages build and deployment. Abre la web y recarga con Ctrl+F5. Inicia sesión. En el menú aparecerá «En pareja». Si no aparece, verifica que se subió el index actualizado y que la rama publicada es main.

## Pruebas con datos ficticios
- Carlos: En pareja > Tareas del hogar > Añadir. Crea «Prueba hogar», asigna a Tatiana. Confirma «Guardado en la nube».
- Tatiana: inicia sesión en otro navegador/dispositivo, entra a En pareja y pulsa Actualizar. Comprueba que ve la tarea. Márcala como completada; Carlos debe verla en Completados después de Actualizar. Prueba editar y eliminar el registro. Ambos tienen estos permisos; eliminar afecta a ambos.
- Repite con una compra y un plan. Confirma que los cambios compartidos no aparecen en las tareas personales. Verifica que libros, diario, notas y objetivos privados siguen intactos en los dos perfiles.
- Abre una misma tarea en los dos dispositivos y edítala. Tras guardar la primera edición, intenta guardar la segunda sin actualizar. Debe mostrar conflicto y no sobrescribir la primera. Actualiza antes de volver a editar. Los cambios son por fila y la base de datos genera una revisión nueva con cada actualización.
- Sin sesión no debe poder consultarse ninguna tabla compartida. Para comprobar una cuenta autenticada que no sea miembro, crea temporalmente una cuenta de prueba desde el panel de administración, sin incorporarla a couple_members. Usando su token de acceso (no service_role), la consulta de couple_items debe devolver cero filas y no debe permitir inserciones; una actualización o eliminación no debe afectar filas. Elimina esa cuenta temporal al terminar. El administrador puede consultar todas las filas.
- Cierra sesión y comprueba que no queda información del usuario anterior en pantalla. No guardes secretos o información especialmente sensible.

## Alcance y límites
La lista se actualiza al entrar al módulo, después de guardar y al pulsar Actualizar. No hay Realtime, notificaciones ni calendario de cuadrícula; los planes tienen fecha y detalles. El campo de cantidad de compras admite texto. Ambas cuentas pueden modificar y eliminar todos los elementos comunes. Las copias personales no incluyen registros compartidos: utiliza el botón de exportación independiente. La copia compartida JSON es exportable pero aún no se restaura desde la interfaz. Si falla la red durante el guardado, actualiza antes de repetirlo para evitar duplicados. No hay almacenamiento offline de los cambios comunes.

## Pruebas de desarrollo
Se comprueban sintaxis JavaScript, referencias HTML, y lógica de interfaz con cliente simulado. No se ha ejecutado la migración en Supabase real ni probado la interfaz en un navegador real. Antes de usar datos importantes, realiza las pruebas anteriores.

## V2.4 — Finanzas personales y del hogar

### Instalación sobre V2.3
1. Exportar los dos perfiles, el espacio compartido y los eventos del calendario. Cerrar las pestañas anteriores.
2. En SQL Editor de Supabase ejecutar `sql/05-finanzas.sql` una sola vez como administrador. Comprobar `finance_items` con RLS activo. No ejecutar 01–04 nuevamente.
3. Subir `index.html`, `README.md`, `css/styles.css`, `js/app.js`, `js/auth.js`, `js/finance-core.js` y `js/finance.js`, conservando las rutas. No subir SQL, ZIP o respaldos personales. No cambiar las claves ni usuarios.
4. Esperar el despliegue y recargar con Ctrl+F5. Entrar a Finanzas.
5. Probar ambos perfiles con registros ficticios antes de introducir datos reales: crear un movimiento privado, comprobar desde el otro perfil que no aparece; crear uno compartido y comprobar que ambos pueden verlo y editarlo. También probar acceso anónimo y consultas directas autenticadas (RLS, no solo ocultación de interfaz).

### Uso
- El selector separa finanzas personales de finanzas del hogar. No se suman entre sí. Cada movimiento se registra en un único ámbito; no hay transferencias automáticas.
- Ingresos y gastos se contabilizan en el mes de su fecha. El balance no equivale al saldo bancario acumulado. Montos enteros COP de 1 a 1.000.000.000.000.
- Presupuestos: un límite por categoría y mes en cada ámbito. El día seleccionado se convierte en el primer día de ese mes.
- Obligaciones: monto previsto mensual a partir de la primera fecha. Si el día no existe en un mes, vence el último día. No genera un gasto ni registra pagos automáticamente; introducir un movimiento real cuando se pague. No hay control de obligaciones pagadas ni final de repetición.
- Metas: monto objetivo y ahorro acumulado manual. No altera el balance; la fecha objetivo es opcional.
- La exportación JSON incluye todos los meses del ámbito seleccionado, no solo el mes visible. No existe importación desde la interfaz para este módulo. Guardar las copias en privado. No almacenar claves, contraseñas, tarjetas ni datos bancarios sensibles.
- Actualizar recarga la información; no hay sincronización instantánea. La revisión por registro impide sobreescritura silenciosa desde esta interfaz. La visibilidad y tipo de un registro no se pueden editar. Los miembros pueden editar y eliminar los registros compartidos.

### Seguridad y pruebas
`finance_items` utiliza RLS y privilegios de columna: el propietario y ámbito no son modificables desde el cliente; los datos compartidos requieren pertenencia a `couple_members`. La consola de administración puede acceder a los datos. Se comprobó sintaxis JS, cálculos puros con Node y la interfaz en Chromium con cliente simulado (creación, gráficos, metas, cambio de ámbito, conflicto, móvil, limpieza al salir). No se ejecutó la migración en Supabase real ni se verificaron las políticas con cuentas reales. El acceso efectivo debe probarse antes de registrar datos financieros. No hay conexión a bancos, ni pagos, ni notificaciones, ni importación de respaldo financiero.

## V3.0 — Hábitos y desarrollo personal

### Instalación desde V2.4
1. Exporta ambos perfiles, el espacio compartido, el calendario y ambos ámbitos financieros. Conserva las copias en privado. Cierra sesión y las pestañas antiguas.
2. Ejecuta únicamente `sql/06-habitos.sql` una vez en SQL Editor de Supabase. Comprueba `habits` con RLS activo. No se modifican las tablas previas.
3. Sube `index.html`, `README.md`, `css/styles.css`, `js/app.js`, `js/auth.js`, `js/habits-core.js` y `js/habits.js` a las mismas rutas del repositorio. No subas SQL ni copias de datos. No cambies la configuración Supabase.
4. Tras el despliegue, recarga con Ctrl+F5. Abre Hábitos. Prueba con registros ficticios antes de introducir información privada. Verifica el resto de módulos.

### Uso
- Crea un hábito con categoría, unidad (minutos, páginas, sesiones o veces), meta entera positiva, fecha inicial y días de la semana. Para actividades binarias usa 1 vez. No hay rutinas precargadas.
- Selecciona un día programado (hoy o anterior), introduce la cantidad total del día, notas opcionales y pulsa Guardar registro. Una entrada diaria por hábito; Guardar reemplaza esa entrada, no suma. Cumplir meta guarda al menos la meta; no sustituye una cantidad superior válida.
- Una meta está cumplida si la cantidad alcanza el objetivo. Los informes cuentan solo días programados hasta hoy, incluido el día actual; horas de estudio son minutos de hábitos de categoría Estudio divididos por 60. Los días de descanso no cuentan. Si no hay metas programadas, el porcentaje no aplica.
- Racha: número de fechas programadas consecutivas cumplidas; el día actual pendiente no rompe la racha hasta que termina. Para un hábito finalizado, se muestra la racha al finalizar. El mapa anual permite seleccionar una fecha; desplaza horizontalmente en pantallas pequeñas.
- Los horarios, meta, unidad y fecha inicial no se modifican después de crear para conservar el historial. Se pueden editar nombre y categoría (reclasifica todo el historial). Finalizar hoy conserva el historial e incluye hoy; puedes crear una nueva definición. Eliminar borra la fila y sus registros tras confirmación.
- Pulsa Actualizar para consultar cambios de otro dispositivo. Las revisiones detectan ediciones simultáneas sobre el mismo hábito, incluso si son de días distintos. Guarda cada formulario antes de cambiar fecha o salir. No hay sincronización en tiempo real ni conexión automática con el calendario, lecturas o entrenamientos externos.
- Exportar JSON incluye todos tus hábitos y registros, incluidos finalizados; no existe importación desde la interfaz. El resto de módulos tiene sus propios respaldos.

### Seguridad y pruebas
`habits` tiene RLS por propietario y permisos de columna; el cliente no puede cambiar propietario, fecha inicial, meta, unidad o días. Cada fila guarda sus registros diarios en JSONB y tiene una revisión actualizada por trigger. La consola de administración puede consultar los datos. No es una base cifrada de extremo a extremo. Se comprobó sintaxis, referencias HTML, cálculo de rachas, fechas bisiestas, cumplimiento parcial, horas y fecha final, y pruebas de Chromium con cliente simulado (creación, registro, completar meta, conflicto, separación simulada y ancho móvil). No se ejecutó SQL en Supabase real ni se probaron las políticas con las cuentas reales. No se desplegó en GitHub.

## V4.0 — Aplicación instalable (PWA)

### Actualización desde V3.0
1. Exporta los respaldos de los dos perfiles, de En pareja, calendario, finanzas (ambos ámbitos) y hábitos. Guarda los archivos en privado. Guarda cambios pendientes y cierra sesión y las pestañas anteriores.
2. No hay migración SQL. No ejecutes de nuevo 01–06, no modifiques las claves ni los usuarios.
3. Sube a la raíz del repositorio `index.html`, `README.md`, `manifest.webmanifest`, `sw.js`, `offline.html`, `icons/` (los cuatro PNG), `css/styles.css` y `js/pwa.js`. Respeta las rutas y no subas SQL, ZIP ni respaldos. El ZIP completo incluye los módulos V3.0 sin cambios.
4. Confirma el despliegue en Actions y que Pages utiliza HTTPS. Abre tu URL publicada habitual y recarga con Ctrl+F5 en escritorio. La URL base relativa del manifiesto y del service worker funciona también bajo `/mi-espacio-personal/`.
5. En la pantalla de inicio de sesión o Personal > Aplicación e instalación, utiliza Instalar aplicación cuando el navegador ofrezca esa opción. Si aparece Cómo instalar, abre las instrucciones. Android: Chrome > menú > Instalar aplicación/Añadir a pantalla de inicio. iPhone: Safari > Compartir > Añadir a pantalla de inicio > Abrir como app web si aparece. Windows: menú de instalación de Chrome o Edge. Los nombres dependen de la versión del navegador. Puede ser necesario visitar la página antes de recibir la opción de instalación.

### Privacidad y funcionamiento
- La PWA requiere conexión para iniciar sesión, consultar y guardar registros. No hay modo de edición offline, cola de escrituras ni notificaciones. Si se pierde la conexión con la app abierta, no se descartan automáticamente los datos que ya están en pantalla: guarda al recuperar la conexión, o exporta una copia cuando sea posible, antes de cerrar.
- El service worker solo almacena `offline.html`, una página pública sin datos. Las navegaciones de la aplicación se solicitan a la red sin caché HTTP a través del worker; nunca almacena respuestas de Supabase, tokens, credenciales, copias JSON ni el HTML de inicio de sesión. No intercepta otras solicitudes, que se comportan como en la V3.0 (incluida la caché HTTP ordinaria de recursos públicos del navegador). La sesión sigue utilizando sessionStorage, no Cache Storage; la instalación no añade persistencia de sesión.
- El navegador comprueba cambios del service worker; también puedes pulsar Buscar actualización. Una actualización del worker queda en espera mientras haya clientes antiguos: guarda, cierra sesión y todas las ventanas y pestañas de esta app y vuelve a abrirla. No se fuerza una recarga ni se activa anticipadamente. Las nuevas versiones de HTML se solicitan a la red normalmente. En futuras publicaciones modifica VERSION en `sw.js` y `js/pwa.js`, y las versiones de consulta de los recursos modificados en HTML o JS. No es necesario reinstalar por cada versión.
- La app instalada puede abrir una sesión distinta de la pestaña del navegador, según el dispositivo; inicia sesión de nuevo si es necesario. La autenticación y las políticas RLS permanecen sin cambios.

### Pruebas de instalación y regresión
- En Chrome/Edge de escritorio, DevTools > Application > Manifest: comprueba nombre, iconos, start URL y scope. En Service Workers comprueba que `sw.js` esté activado; en Cache Storage verifica que la caché de Nuestro espacio contenga únicamente `offline.html`. Tras abrir con conexión una vez y activar el worker, prueba desconectar y recargar sin datos pendientes: debe aparecer No hay conexión. Restablece la red y pulsa Reintentar.
- Instala en Android y/o iPhone desde la URL HTTPS y abre el icono. Verifica el modo independiente, inicio de sesión, cambio de perfil y sincronización entre dispositivos. No pruebes desconexión con datos importantes sin guardar. Prueba Buscar actualización. Verifica Lecturas, Tareas, Calendario, En pareja, Finanzas y Hábitos con registros ficticios.
- Se validaron sintaxis de todos los JS, referencias HTML, manifiesto, dimensiones de iconos, y conservación byte a byte de los módulos anteriores. Las pruebas simuladas del worker cubren instalación, navegación, fallback, exclusión de API y limpieza de cachés antiguas. Chromium permitió validar la interfaz móvil con un registro de worker simulado, pero bloqueó la navegación al servidor local por política del entorno. No se verificó instalación real, activación real del worker, iOS/Android, ni conexión con Supabase o GitHub. Las pruebas anteriores deben realizarse en la página publicada.

### Archivos nuevos y modificados
`manifest.webmanifest`, `sw.js`, `offline.html`, `icons/`, `js/pwa.js` son nuevos. `index.html`, `css/styles.css` y README se modifican. No se cambian los módulos de negocio, autenticación, almacenamiento, configuración ni SQL.

</details>

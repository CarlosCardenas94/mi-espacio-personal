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

# Mi espacio personal

Una web estática en español con biblioteca, diario de Don Quijote, planificador y notas. HTML, CSS y JavaScript; no tiene dependencias ni servidor de datos.

## Publicar en GitHub Pages

1. Crea un repositorio público llamado `mi-espacio-personal` (o usa uno existente).
2. Sube el contenido de este proyecto a la raíz, manteniendo las carpetas `css`, `js` y `lecturas`. `index.html` debe quedar en la raíz. No subas el ZIP ni archivos JSON de copias personales.
3. Guarda los cambios en la rama `main`.
4. En el repositorio, entra a Settings → Pages. Elige Deploy from a branch, `main`, `/(root)` y Save.
5. Cuando GitHub confirme el despliegue, abre `https://TU-USUARIO.github.io/mi-espacio-personal/` (sustituye usuario y repositorio por los tuyos).

Documentación: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Probar localmente

Abre una terminal en esta carpeta y ejecuta `python -m http.server 8000` (en Windows también puedes usar `py -m http.server 8000`). Visita http://localhost:8000/. También puedes usar Live Server en VS Code. Abrir `index.html` como archivo directo no garantiza que el almacenamiento se comparta con el diario.

## Recuperar el progreso del diario anterior

Abre el HTML anterior en el mismo navegador que usabas, presiona **Exportar copia** y guarda el JSON. En el sitio nuevo entra a Lecturas → Abrir diario → Importar copia, selecciona ese JSON. El panel de inicio leerá el progreso al regresar. El HTML original no contiene las notas ni los capítulos marcados: estaban guardados en tu navegador.

## Privacidad y copias

GitHub Pages publica el código; las entradas que escribas en la web se guardan en `localStorage` en el navegador, no en el repositorio. No hay autenticación, sincronización ni cifrado propio. Evita almacenar datos sensibles y no subas copias JSON al repositorio. Usa Personal → Descargar copia JSON para respaldar toda la aplicación y trasladar los datos. Importar reemplaza los datos existentes; conserva una copia previa. Cada dominio, navegador o perfil puede tener sus propios datos.

## Archivos

- `index.html`: vistas y formularios de la aplicación; puedes cambiar el saludo aquí.
- `css/styles.css`: diseño adaptable y colores.
- `js/storage.js`: validación, guardado local y copias de seguridad.
- `js/app.js`: navegación, biblioteca, tareas, estadísticas y notas.
- `lecturas/quijote.html`: diario original con enlace de regreso, calendario de 18 semanas y 126 capítulos; conserva sus fechas iniciales y la clave de almacenamiento.

El resto de libros usa progreso numérico de páginas o capítulos, no calendarios diarios específicos. Puedes ampliar el proyecto con módulos nuevos.

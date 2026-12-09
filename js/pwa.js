/* Instalación y ciclo de actualización de la PWA; no administra datos de usuarios. */
(() => {
  'use strict';
  const VERSION = '5.0.0';
  const all = name => [...document.querySelectorAll('[data-pwa-' + name + ']')];
  const text = (name, value) => all(name).forEach(el => el.textContent = value);
  const hide = (name, value) => all(name).forEach(el => el.hidden = value);
  const display = window.matchMedia('(display-mode: standalone)');
  const installed = () => display.matches || navigator.standalone === true;
  let prompt = null, registration = null, checking = false, prompted = false;
  function connection() {
    hide('offline', navigator.onLine !== false);
    text('connection', navigator.onLine === false ? 'Sin conexión detectada. No cierres la aplicación si tienes cambios pendientes.' : 'Conexión disponible según el dispositivo; el estado de guardado se comprueba por separado.');
  }
  function installUI() {
    hide('install', installed());
    text('install', prompt ? 'Instalar aplicación' : 'Cómo instalar');
    text('mode', installed() ? 'Modo aplicación' : 'Modo navegador');
    if (installed()) hide('help', true);
  }
  function status(value) { text('status', value); }
  function waiting() { status('Actualización preparada. Guarda tus cambios, cierra sesión y cierra todas las pestañas y ventanas de Nuestro espacio. Luego vuelve a abrirlo.'); }
  window.addEventListener('beforeinstallprompt', e => {e.preventDefault();prompt = e;installUI();});
  window.addEventListener('appinstalled', () => {prompt = null;hide('help', true);hide('install', true);status('Aplicación instalada.');});
  display.addEventListener?.('change', installUI);
  all('install').forEach(button => button.addEventListener('click', async () => {
    if (installed() || prompted) return;
    if (!prompt) {all('help').forEach(el => el.hidden = !el.hidden);return;}
    const deferred = prompt;prompt = null;prompted = true;
    try {await deferred.prompt();const choice = await deferred.userChoice;status(choice.outcome === 'accepted' ? 'Instalación solicitada al navegador.' : 'Instalación cancelada. Puedes instalar desde el menú del navegador.');}
    catch (_) {hide('help', false);}
    finally {prompted = false;installUI();}
  }));
  function observe(reg) {
    if (reg.waiting) waiting();
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing;
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed') {
          if (reg.waiting || navigator.serviceWorker.controller) waiting();
          else status('Preparación inicial completada.');
        }
      });
    });
  }
  async function checkUpdate() {
    if (!registration || checking) return;
    if (registration.waiting) {waiting();return;}
    if (navigator.onLine === false) {status('Conéctate a internet para buscar actualizaciones.');return;}
    checking = true; all('check').forEach(el => el.disabled = true);
    status('Buscando actualizaciones…');
    try {
      await registration.update();
      if (registration.waiting) waiting();
      else if (registration.installing) status('Preparando archivos de actualización…');
      else status('No se detectó una actualización del servicio. La versión de esta página es ' + VERSION + '.');
    } catch (_) {status('No se pudo comprobar la actualización. Revisa tu conexión.');}
    finally {checking = false;all('check').forEach(el => el.disabled = false);}
  }
  all('check').forEach(button => button.addEventListener('click', checkUpdate));
  text('version', VERSION);connection();installUI();
  window.addEventListener('online', connection);window.addEventListener('offline', connection);
  if (!window.isSecureContext || !('serviceWorker' in navigator)) {
    status('El modo PWA requiere HTTPS y un navegador compatible. Puedes seguir usando la web.');
    return;
  }
  navigator.serviceWorker.register('./sw.js', {scope: './', updateViaCache: 'none'}).then(reg => {
    registration = reg;all('check').forEach(el => el.disabled = false);observe(reg);
    if (!reg.waiting) status('Servicio de instalación registrado.');
  }).catch(() => status('No se pudo activar el modo PWA. La aplicación web sigue disponible.'));
  // El navegador activa nuevas versiones al cerrar los clientes viejos; nunca forzamos recarga.
})();

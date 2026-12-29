(() => {
  const hint = document.getElementById('offline-status');
  const status = text => {
    if (hint) hint.textContent = text;
  };

  if (!('serviceWorker' in navigator)) {
    status('offline-modus nicht verfügbar');
    return;
  }

  // This script lives beside sw.js, even when opened from games/*.html.
  const script = new URL('sw.js', document.currentScript.src);
  navigator.serviceWorker.register(script).then(registration => {
    const worker = registration.installing || registration.waiting || registration.active;
    function update() {
      if (registration.active?.state === 'activated') {
        status('funktioniert auch offline');
      } else if (!worker || worker.state === 'redundant') {
        status('offline-modus nicht verfügbar · bitte online neu laden');
      }
    }
    worker?.addEventListener('statechange', update);
    update();
  }).catch(() => status('offline-modus nicht verfügbar · bitte online neu laden'));
})();

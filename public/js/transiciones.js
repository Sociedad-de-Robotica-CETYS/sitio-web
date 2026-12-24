// Transiciones entre páginas. La animación vive en src/styles/global.css; aquí solo se decide cuál toca:
//   abre / cierra        de una lista a su ficha y de regreso: viaja la foto elegida y lo demás se funde
//   derecha / izquierda  entre pestañas, según su orden en el menú
//   cambia               lo demás (otro idioma, avisos): fundido corto
// Va en <head> y bloquea el primer dibujo a propósito: el navegador necesita saberlo antes de animar.
(function () {
  var MENU = ['', 'nosotros', 'robots', 'competencias', 'noticias', 'unete', 'patrocinadores', 'contacto'];
  function partes(url) {
    return new URL(url).pathname.replace(/^\/en(?=\/|$)/, '').split('/').filter(Boolean);
  }
  function clase(de, a) {
    if (de[0] === a[0] && a.length > de.length && de.length) return 'abre';
    if (de[0] === a[0] && a.length < de.length && a.length) return 'cierra';
    // De la portada u otra página directo a una ficha: también se abre si su foto está a la vista.
    if (a.length > 1) return 'abre';
    var i = MENU.indexOf(de[0] || '');
    var j = MENU.indexOf(a[0] || '');
    if (i < 0 || j < 0 || i === j) return 'cambia';
    return j > i ? 'derecha' : 'izquierda';
  }
  /** Le da nombre a la foto que viaja, solo si se ve en pantalla, y se lo quita al terminar. */
  function nombrar(ficha, transicion) {
    if (ficha.length < 2) return;
    var n = document.querySelector('[data-viaja="' + CSS.escape(ficha.join('/')) + '"]');
    if (!n) return;
    var c = n.getBoundingClientRect();
    if (c.bottom < 80 || c.top > innerHeight - 40) return;
    n.style.viewTransitionName = 'foto';
    transicion.finished.finally(function () {
      n.style.viewTransitionName = '';
    });
  }

  if (!('onpagereveal' in window)) {
    // Navegadores sin transición entre documentos (Firefox): la página nueva entra con una animación propia.
    document.documentElement.classList.add('entra');
    return;
  }
  function preparar(e, activacion) {
    if (!e.viewTransition || !activacion || !activacion.from || !activacion.entry || !activacion.entry.url || !activacion.from.url) return;
    var de = partes(activacion.from.url);
    var a = partes(activacion.entry.url);
    var tipo = clase(de, a);
    e.viewTransition.types.add(tipo);
    if (tipo === 'abre') nombrar(a, e.viewTransition);
    if (tipo === 'cierra') nombrar(de, e.viewTransition);
  }
  addEventListener('pageswap', function (e) {
    preparar(e, e.activation);
  });
  addEventListener('pagereveal', function (e) {
    preparar(e, window.navigation && navigation.activation);
  });
})();

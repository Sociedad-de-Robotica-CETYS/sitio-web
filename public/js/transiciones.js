// Transiciones entre páginas. La animación vive en src/styles/global.css; aquí solo se decide el sentido.
// Va en <head> y bloquea el primer dibujo a propósito: el navegador necesita saberlo antes de animar.
(function () {
  var raiz = document.documentElement;
  if ('onpagereveal' in window) {
    // Al regresar en el historial, la página anterior empuja desde el otro lado.
    window.addEventListener('pagereveal', function (e) {
      var a = window.navigation && navigation.activation;
      if (!e.viewTransition || !a || !a.from) return;
      if (a.navigationType === 'traverse' && a.entry.index < a.from.index) e.viewTransition.types.add('regresa');
    });
  } else {
    // Navegadores sin transición entre documentos (Firefox): la página nueva entra con una animación propia.
    raiz.classList.add('entra');
  }
})();

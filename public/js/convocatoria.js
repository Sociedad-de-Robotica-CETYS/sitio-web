// Cierra solos el aviso superior y el registro de Únete cuando pasa la fecha de cierre de la
// convocatoria, aunque nadie vuelva a publicar el sitio. Archivo externo (no en línea) para que la
// política de seguridad del sitio pueda prohibir scripts en línea.
(function () {
  var ahora = Date.now();
  function vencido(el) {
    var dia = el && el.getAttribute('data-cierra');
    return !!dia && ahora > new Date(dia + 'T23:59:59').getTime();
  }
  document.querySelectorAll('.aviso-superior[data-cierra]').forEach(function (el) {
    if (vencido(el)) el.hidden = true;
  });
  document.querySelectorAll('[data-registro]').forEach(function (caja) {
    var abierto = caja.querySelector('[data-abierto]');
    if (vencido(abierto)) {
      abierto.hidden = true;
      var cerrado = caja.querySelector('[data-cerrado]');
      if (cerrado) cerrado.hidden = false;
    }
  });
})();

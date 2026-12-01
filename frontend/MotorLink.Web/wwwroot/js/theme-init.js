// MotorLink · aplica el tema (claro/oscuro) ANTES de pintar la página para evitar parpadeos.
// Script clásico (no módulo) cargado en <head>; la CSP no permite scripts en línea.
(function () {
    var d = document.documentElement;
    var t = null;
    try { t = localStorage.getItem('ml-theme'); } catch (e) { /* almacenamiento bloqueado */ }
    if (t !== 'light' && t !== 'dark') t = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    d.setAttribute('data-theme', t);
    d.setAttribute('data-bs-theme', t);
    d.classList.add('js');
})();

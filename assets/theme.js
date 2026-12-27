// Applies the saved theme before first paint, then wires the header button.
(function () {
  var root = document.documentElement;
  var media = window.matchMedia('(prefers-color-scheme: dark)');
  function saved() { try { return localStorage.getItem('ax-theme'); } catch (e) { return null; } }
  function current() { var s = saved(); return s === 'dark' || s === 'light' ? s : media.matches ? 'dark' : 'light'; }
  function label() {
    var b = document.querySelector('.theme-btn');
    if (b) b.textContent = root.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode';
  }
  function apply() { root.dataset.theme = current(); label(); }
  apply();
  if (media.addEventListener) media.addEventListener('change', apply);
  document.addEventListener('DOMContentLoaded', function () {
    label();
    var b = document.querySelector('.theme-btn');
    if (!b) return;
    b.hidden = false;
    b.addEventListener('click', function () {
      var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('ax-theme', next); } catch (e) { /* private mode */ }
      root.dataset.theme = next;
      label();
    });
  });
})();

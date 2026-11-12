(function () {
  function apply() {
    var saved = null;
    try {
      saved = localStorage.getItem('theme');
    } catch (error) {
    }
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.dataset.theme = saved;
    }
  }

  apply();
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) apply();
  });
})();

// Chosen appearance before first paint (no flash). A file, because the CSP forbids inline scripts.
try {
  var t = localStorage.getItem('groschen.theme');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
} catch (e) {}

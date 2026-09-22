// Runs before first paint so a saved theme does not flash. Kept as a file (not inline) so the CSP can stay strict.
try {
  var t = localStorage.getItem('nc.theme');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
} catch {}

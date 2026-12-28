(function () {
  try {
    var root = document.documentElement;
    var theme = localStorage.getItem('finasist-theme') || root.getAttribute('data-theme');
    var textSize = localStorage.getItem('finasist-text-size') || root.getAttribute('data-text-size');
    var contrast = localStorage.getItem('finasist-contrast') || root.getAttribute('data-contrast');
    root.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
    if (textSize === 'large' || textSize === 'x-large') {
      root.setAttribute('data-text-size', textSize);
    } else {
      root.setAttribute('data-text-size', 'normal');
    }
    root.setAttribute('data-contrast', contrast === 'high' ? 'high' : 'normal');
  } catch {
    document.documentElement.setAttribute('data-theme', 'light');
    document.documentElement.setAttribute('data-text-size', 'normal');
    document.documentElement.setAttribute('data-contrast', 'normal');
  }
})();

// Visit and read counter of melbees.games (Marketing#96): Google Analytics 4, stream "Site melbees.games".
// "artigo_lido" = 75% of the article reached and 30 s with the page visible.
(() => {
  // Only the public site counts (previews and local servers stay out), and alias pages redirect before being read.
  if (location.hostname !== 'melbees.games' || document.querySelector('meta[http-equiv="refresh"]')) return;
  const id = 'G-YXE2FT28NC';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  // EEA, United Kingdom and Switzerland: no measurement cookie unless consent is given.
  gtag('consent', 'default', { analytics_storage: 'denied', region: ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IS', 'IE', 'IT', 'LV', 'LI', 'LT', 'LU', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'GB', 'CH'] });
  gtag('js', new Date());
  gtag('config', id, { allow_google_signals: false, allow_ad_personalization_signals: false });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.append(script);

  const text = document.querySelector('article.post .post-body');
  if (!text) return;
  let seconds = 0, reached = false, sent = false;
  function check() {
    const box = text.getBoundingClientRect();
    if (window.innerHeight - box.top >= box.height * 0.75) reached = true;
    if (sent || !reached || seconds < 30) return;
    sent = true;
    clearInterval(timer);
    gtag('event', 'artigo_lido', { idioma: document.documentElement.lang });
  }
  const timer = setInterval(() => { if (!document.hidden) seconds++; check(); }, 1000);
  window.addEventListener('scroll', check, { passive: true });
})();

// Visit and read counter of melbees.games (Marketing#96): Google Analytics 4, stream "Site melbees.games".
// "artigo_lido" = 75% of the article reached and 30 s with the page visible.
(() => {
  // Only the public site counts (previews and local servers stay out), and alias pages redirect before being read.
  if (location.hostname !== 'melbees.games' || document.querySelector('meta[http-equiv="refresh"]')) return;
  const id = 'G-YXE2FT28NC';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  const steps = document.querySelectorAll('a[data-tapit-step]');
  const config = { allow_google_signals: false, allow_ad_personalization_signals: false };
  if (steps.length) {
    gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    const channels = ['kwai', 'tiktok', 'instagram', 'facebook', 'youtube', 'whatsapp', 'discord', 'telegram', 'email', 'qr', 'reddit', 'threads', 'bluesky', 'linkedin', 'x'];
    const source = new URLSearchParams(location.search).get('utm_source')?.toLowerCase();
    const canal = !source ? 'direto' : channels.includes(source) ? source : 'outro';
    config.page_location = document.querySelector('link[rel="canonical"]').href + (source ? `?utm_source=${canal}` : '');
    config.page_referrer = '';
    for (const step of steps) {
      step.addEventListener('click', () => {
        gtag('event', `tapit_${step.dataset.tapitStep}`, { canal, idioma: document.documentElement.lang });
      });
    }
  } else {
    // EEA, United Kingdom and Switzerland: no measurement cookie unless consent is given.
    gtag('consent', 'default', { analytics_storage: 'denied', region: ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IS', 'IE', 'IT', 'LV', 'LI', 'LT', 'LU', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'GB', 'CH'] });
  }
  gtag('js', new Date());
  gtag('config', id, config);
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

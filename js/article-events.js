(() => {
  const article = document.querySelector('article.main-article .article-content');
  if (!article || !location.pathname.startsWith('/p/')) return;
  function progress() {
    const box = article.getBoundingClientRect();
    if (!box.height || box.top + box.height * 0.9 > innerHeight || box.bottom < 0 || !window.umami) return;
    removeEventListener('scroll', progress);
    window.umami.track('article-90');
  }
  addEventListener('scroll', progress, { passive: true });
  article.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (link && /^https?:$/.test(link.protocol) && link.hostname !== location.hostname) {
      window.umami?.track('article-outbound');
    }
  });
})();

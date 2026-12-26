(() => {
  const c = document.currentScript.dataset;
  const fine = matchMedia('(any-pointer:fine)');
  const root = document.documentElement;
  const gif = c.mode === 'gif';
  const node = document.createElement(gif ? 'img' : 'div');
  node.className = 'site-pointer ' + c.mode;
  node.setAttribute('aria-hidden','true');
  node.style.width = node.style.height = c.size + 'px';
  node.style.color = c.color;
  node.hidden = true;
  document.body.append(node);
  let current = '', inside = false;
  function hide() {
    node.hidden = true;
    root.classList.remove('custom-pointer');
  }
  function show() {
    if (!inside || !fine.matches || (gif && (!node.complete || !node.naturalWidth))) return hide();
    node.hidden = false;
    root.classList.add('custom-pointer');
  }
  if (gif) {
    node.alt = '';
    node.onload = show;
    node.onerror = hide;
  }
  document.addEventListener('pointermove', e => {
    if (!fine.matches || e.pointerType !== 'mouse') { inside=false; return hide(); }
    const type = e.target.closest('input:not([type=button]):not([type=submit]),textarea,[contenteditable=true]') ? 'text'
      : e.target.closest('a,button,summary,select,[role=button]') ? 'link' : 'normal';
    inside = gif || type !== 'text';
    if (current !== type) {
      current = type;
      node.classList.toggle('active',type === 'link');
      if (gif) node.src = '/images/cursor/' + encodeURIComponent(c[type]);
    }
    node.style.transform = 'translate3d('+e.clientX+'px,'+e.clientY+'px,0)' +
      (gif ? '' : ' translate(-50%,-50%)' + (type==='link' ? ' scale(1.25)' : ''));
    show();
  }, {passive:true});
  function leave(){inside=false;hide();}
  document.addEventListener('pointerout',e=>{if(!e.relatedTarget)leave()});
  window.addEventListener('blur',leave);
  fine.addEventListener('change',leave);
})();

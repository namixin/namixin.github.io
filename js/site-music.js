(() => {
  const button = document.getElementById('site-music');
  if (!button) return;
  const music = new Audio();
  const tracks = [...document.querySelectorAll('.article-audio audio')];
  const preference = 'studio.bgm.enabled';
  const position = 'studio.bgm.position';
  const read = (store, key) => { try { return window[store].getItem(key); } catch { return null; } };
  const write = (store, key, value) => { try { window[store].setItem(key, value); } catch {} };
  let enabled = read('localStorage', preference) !== 'off';
  let blocked = false, failed = false, pending = false, sequence = 0;
  const occupied = () => tracks.some(t => !t.paused && !t.ended);
  music.preload = 'none';
  music.loop = true;
  music.volume = Number(button.dataset.volume) / 100;
  music.src = button.dataset.src;
  music.addEventListener('loadedmetadata', () => {
    try {
      const saved = JSON.parse(read('sessionStorage', position));
      if (saved?.src === music.src && saved.time > 0 && saved.time < music.duration)
        music.currentTime = saved.time;
    } catch {}
  }, {once:true});

  function draw() {
    const active = enabled && !blocked && !failed;
    const label = !enabled || blocked ? '开启音乐' : failed ? '重试音乐' :
      occupied() ? '配乐暂停中' : pending ? '连接中' : '关闭音乐';
    button.textContent = '♫ ' + label;
    button.title = failed ? '音频加载失败，请检查地址或格式' :
      occupied() && active ? '点击取消文章播放结束后的自动恢复' : label;
    button.setAttribute('aria-pressed', String(active));
    button.hidden = false;
  }

  async function reconcile() {
    const id = ++sequence;
    if (!enabled || occupied() || blocked || failed) {
      music.pause();
      pending = false;
      draw();
      return;
    }
    pending = true;
    draw();
    try {
      await music.play();
    } catch (error) {
      if (id !== sequence) return;
      blocked = error.name === 'NotAllowedError';
      failed = !blocked;
    }
    if (id === sequence) { pending = false; draw(); }
  }
  button.addEventListener('click', () => {
    enabled = !enabled || blocked || failed;
    if (failed) music.load();
    blocked = failed = false;
    write('localStorage', preference, enabled ? 'on' : 'off');
    reconcile();
  });
  for (const track of tracks) {
    track.addEventListener('play', () => {
      for (const other of tracks) if (other !== track) other.pause();
      reconcile();
    });
    for (const event of ['pause','ended','error']) track.addEventListener(event, reconcile);
  }
  window.addEventListener('pagehide', () => {
    ++sequence;
    if (music.readyState) write('sessionStorage', position, JSON.stringify({src:music.src,time:music.currentTime}));
    music.pause();
  });
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    enabled = read('localStorage', preference) !== 'off';
    reconcile();
  });
  reconcile();
})();

(() => {
  const player = document.getElementById('site-music');
  if (!player) return;
  const button = player.querySelector('button'), list = player.querySelector('select');
  const audio = new Audio(), embeds = [...document.querySelectorAll('.article-audio audio')];
  const read = (store,key) => { try { return window[store].getItem(key); } catch { return null; } };
  const write = (store,key,value) => { try { window[store].setItem(key,value); } catch {} };
  const pref = 'studio.bgm.enabled', session = 'studio.bgm.choice';
  let enabled = read('localStorage',pref)!=='off', blocked=false, failed=false, pending=false;
  let current='', cue='', rehearsal=false, sequence=0, initialized=false, resume=0;
  const occupied = () => embeds.some(t => !t.paused && !t.ended);
  audio.preload='none';
  audio.loop=true;
  audio.volume=Number(player.dataset.volume)/100;

  function draw() {
    player.hidden=!current;
    button.textContent='♫ '+(!enabled || blocked ? '开启音乐' : failed ? '重试音乐' :
      occupied() ? '配乐暂停中' : pending ? '连接中' : '关闭音乐');
    button.title=failed ? '音频加载失败，请重试或换一首' : button.textContent;
    button.setAttribute('aria-pressed',String(enabled && !blocked && !failed));
  }
  async function play() {
    const id=++sequence;
    if (!current || !enabled || occupied() || blocked || failed) {
      audio.pause(); pending=false; draw(); return;
    }
    pending=true;
    draw();
    try { await audio.play(); }
    catch (e) {
      if (id!==sequence) return;
      blocked=e.name==='NotAllowedError';
      failed=!blocked;
    }
    if (id===sequence) { pending=false; draw(); }
  }
  function remember() {
    if (!rehearsal && current) write('sessionStorage',session,JSON.stringify({
      cue,src:current,time:audio.readyState ? audio.currentTime : resume
    }));
  }
  function select(src,time=0) {
    list.value=src;
    if (src===current) { remember(); draw(); return; }
    ++sequence;
    audio.pause();
    current=src;
    resume=time;
    blocked=failed=pending=false;
    if (src) audio.src=src;
    else { audio.removeAttribute('src'); audio.load(); }
    remember();
    play();
  }
  function label(src) {
    const file=src.split(/[?#]/)[0].split('/').pop() || '背景音乐';
    try { return decodeURIComponent(file).replace(/(-[a-f0-9]{10})?\.[^.]+$/i,'').replaceAll('_',' '); }
    catch { return file; }
  }
  function sync({index=0,chapter=0,opened=false,completed=false,preview=false}={}) {
    rehearsal=preview;
    const story=window.petStory, songs=story?.bgm || [], names=story?.trackNames || [];
    const first=songs[0] || player.dataset.src || '';
    const available=new Map();
    let target=first, phase=0;
    for (let i=0;i<=6;i++) {
      const src=i===0 ? first : songs[i];
      if (!src) continue;
      if (i<=index && (i<=chapter || i===6)) { target=src; phase=i; }
      if (src!=='-' && (i<=chapter || (i===6 && (opened || index===6)) || completed))
        available.set(src,names[i] || available.get(src) || label(src));
    }
    if (completed && index!==6) { target=first; phase='home'; }
    const nextCue=phase+'|'+target;
    const previous=cue;
    cue=nextCue;
    list.replaceChildren();
    for (const [src,title] of available) list.add(new Option(title,src));
    const unchanged=initialized && previous===cue && available.has(current);
    initialized=true;
    if (unchanged) { list.value=current; return; }
    let saved;
    if (!rehearsal) {
      try { saved=JSON.parse(read('sessionStorage',session)); } catch {}
    }
    if (target==='-') select('');
    else if (saved?.cue===cue && available.has(saved.src)) select(saved.src,saved.time);
    else select(target || available.keys().next().value || '');
  }
  window.addEventListener('pet-music',e=>sync(e.detail));
  audio.addEventListener('loadedmetadata',()=>{
    if (resume>0 && resume<audio.duration) audio.currentTime=resume;
    resume=0;
  });
  button.onclick=()=>{
    enabled=!enabled || blocked || failed;
    if (failed) audio.load();
    blocked=failed=false;
    if (!rehearsal) write('localStorage',pref,enabled?'on':'off');
    play();
  };
  list.onchange=()=>{
    enabled=true;
    if (!rehearsal) write('localStorage',pref,'on');
    select(list.value);
  };
  function retry(e) {
    if (!blocked || !enabled || player.contains(e.target)) return;
    blocked=false;
    play();
  }
  for (const event of ['click','keydown']) document.addEventListener(event,retry);
  for (const track of embeds) {
    track.addEventListener('play',()=>{
      for (const other of embeds) if (other!==track) other.pause();
      play();
    });
    for (const event of ['pause','ended','error']) track.addEventListener(event,play);
  }
  window.addEventListener('pagehide',()=>{ ++sequence; remember(); audio.pause(); });
  window.addEventListener('pageshow',e=>{
    if (!e.persisted) return;
    if (!rehearsal) enabled=read('localStorage',pref)!=='off';
    play();
  });
  document.addEventListener('DOMContentLoaded',()=>{ if (!initialized) sync(); });
})();

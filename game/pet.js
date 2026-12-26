(() => {
  const root = document.querySelector('#companion'), story = window.petStory;
  if (!root || !story || !window.petSprite) return;
  const pick = selector => root.querySelector(selector);
  const panel = pick('section'), actions = pick('.pet-actions'), fold = pick('.pet-fold');
  const body = pick('.pet-body'), draw = petSprite(pick('canvas'));
  const params = root.hasAttribute('data-rehearse') && new URLSearchParams(location.search);
  const stage = params && params.get('stage');
  const start = stage && Number(params.get('line')) || 0;
  const preview = location.protocol === 'file:' ? window.petPreview :
    (stage && /^[0-6]$/.test(stage) ? {chapter:Math.min(5,Number(stage)), line:start, idle:start, answers:{}, posts:[], visits:[]} : null);
  const key = 'nami.companion.v1';
  let state = {chapter:0, line:0, visits:[], posts:[], answers:{}, idle:0};
  function load() {
    if (preview) return Object.assign(state,preview);
    try { Object.assign(state, JSON.parse(localStorage.getItem(key))); } catch {}
  }
  function save() {
    if (preview) return Object.assign(preview,state);
    try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
  }
  const path = url => decodeURI(new URL(url, location.href).pathname).replace(/\/*$/, '/');
  const here = path(location.href);
  const menu = [...document.querySelectorAll('#main-menu > li > a[href]')]
    .filter(a => a.origin === location.origin).map(a => path(a.href));
  const keys = ['intro','idle','memory','after','ending','final'];
  const chapters = keys.map((key,i)=>i%2 ? null : story[key]);
  function trackIndex() {
    const secret = story.secret && here===path(story.secret);
    return secret || stage==='6' ? 6 : state.chapter;
  }
  function syncStage() {
    const lines = chapters[state.chapter];
    if (lines && !lines.length) { state.chapter++; state.line=0; state.idle=0; save(); }
    else if (lines && state.line >= lines.length) { state.line=0; save(); }
    const index = trackIndex();
    if (index===6 && state.chapter===5 && !state.secretOpened) {
      state.secretOpened=true;
      save();
    }
    if (here==='/' && state.returnPending && !document.hidden && !preview) {
      state.returnPending=false;
      state.completed=true;
      save();
    }
    const background = story.backgrounds.slice(0,index+1).filter(Boolean).pop();
    document.body.style.backgroundImage = background && background!=='-' ?
      'url('+JSON.stringify(background)+')' : '';
    document.body.classList.toggle('story-background', Boolean(background && background!=='-'));
    window.dispatchEvent(new CustomEvent('pet-music',{detail:{
      index, chapter:state.chapter, opened:state.secretOpened,
      completed:state.completed, preview:Boolean(preview)
    }}));
  }
  const ready = () => state.chapter === 1 ? menu.every(url => state.visits.includes(url))
    : state.chapter === 3 && state.posts.length >= 5;
  let timer, mode;
  const activities = ['read','write','computer'];
  let activity = 0;
  function rotateActivity() {
    if (!document.hidden) {
      draw(activities[activity]);
      activity = (activity+1) % activities.length;
    }
    timer = setTimeout(rotateActivity, 30000);
  }
  function pose(name, index) {
    clearTimeout(timer);
    const face = story.faces[keys[state.chapter]]?.[index];
    if (index!==undefined || name!=='think') name=face || story.poses[trackIndex()] || name;
    body.setAttribute('aria-label', name === 'think' ? '她在沉思，点击听她说' : '和她说话');
    draw(state.folded ? 'off' : name);
    if (name === 'idle' && !state.folded && !story.poses[trackIndex()] && panel.hidden) timer = setTimeout(rotateActivity, 45000);
  }
  function close() {
    panel.hidden = true;
    mode = '';
    const awaitingSecret = state.chapter===5 && story.secret && trackIndex()!==6 && !state.secretShown;
    pose(ready() || awaitingSecret ? 'think' : 'idle');
  }
  function say(line, face, buttons, kind='chat', index) {
    mode = kind;
    panel.hidden = false;
    pick('.pet-text').textContent = line;
    actions.replaceChildren();
    for (const [label, run] of buttons) {
      const el = document.createElement(typeof run === 'string' ? 'a' : 'button');
      el.textContent = label;
      if (typeof run === 'string') el.href = run;
      else el.onclick = run;
      actions.append(el);
    }
    pose(face,index);
  }
  function next(answer) {
    if (answer) state.answers[state.chapter] = answer;
    if (++state.line >= chapters[state.chapter].length) {
      state.chapter++;
      state.line = 0;
      state.idle = 0;
      syncStage();
      close();
    } else dialogue();
    save();
  }
  function dialogue() {
    const {chapter:c,line:i} = state, lines = chapters[c];
    const choice = story.choices[c];
    const options = choice && choice.at===i+1 && choice.labels.length ? choice.labels : null;
    const face = c === 0 && !i ? 'wave' : c === 2 && i < (choice?.at || lines.length) ? 'worry'
      : i === lines.length-1 ? 'happy' : 'idle';
    say(lines[i], face, options ? options.map(a => [a, () => next(a)])
      : [[i === lines.length-1 ? '结束' : '继续 ›', () => next()]], options ? 'choice' : 'story', i);
  }
  function talk() {
    load();
    if (mode === 'choice') return;
    if (mode === 'story') return next();
    if (chapters[state.chapter]) return dialogue();
    if (ready()) {
      state.chapter++;
      state.line=0;
      save();
      syncStage();
      return chapters[state.chapter] ? dialogue() : close();
    }
    const pool = story[keys[state.chapter]];
    const link = state.chapter===5 && trackIndex()!==6 && /^\/(?!\/)/.test(story.secret);
    if (link && (!state.secretShown || !pool.length || state.idle % (pool.length+1)===0)) {
      state.secretShown=true;
      state.idle=1;
      save();
      return say(story.secretLine,'gentle',[['打开文章',story.secret]]);
    }
    if (!pool.length) {
      close();
      pose('wave');
      timer=setTimeout(close,1400);
      return;
    }
    const index = link ? (state.idle-1) % (pool.length+1) : state.idle % pool.length;
    state.idle++;
    save();
    say(pool[index], 'happy', [['关闭',close]], 'chat', index);
  }
  function refresh() {
    load();
    syncStage();
    root.classList.toggle('folded', !!state.folded);
    fold.textContent = state.folded ? '✦' : '−';
    fold.title = state.folded ? '唤回桌宠' : '收起桌宠';
    fold.setAttribute('aria-label',fold.title);
    close();
  }
  fold.onclick = () => { state.folded = !state.folded; save(); refresh(); };
  body.onclick = talk;
  pick('.pet-close').onclick = close;
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  addEventListener('pageshow', e => { if (e.persisted) refresh(); });
  addEventListener('storage', e => { if (!preview && e.key === key) refresh(); });
  document.addEventListener('visibilitychange', () => {
    if (here==='/' && !document.hidden && !preview) { load(); if (state.returnPending) syncStage(); }
  });
  root.hidden = false;
  refresh();
  const first = !state.visits.includes(here);
  if (first && menu.includes(here)) { state.visits.push(here); save(); }
  if (trackIndex()===6) close();
  else if (!state.folded && chapters[state.chapter]) dialogue();
  else if (preview && !state.folded && !ready() && !(state.chapter===5 && story.secret)) talk();
  else if (!state.folded && first && story.visits[here] && state.chapter === 1)
    say(story.visits[here], 'wave', [['关闭',close]]);
  else close();

  const post = root.dataset.post, article = document.querySelector('article.main-article .article-content');
  function read() {
    const box = article.getBoundingClientRect();
    if (document.hidden || !box.height || box.top + box.height * .9 > innerHeight || box.bottom < 0) return;
    load();
    if (trackIndex()===6) {
      if (state.chapter===5) { state.returnPending=true; save(); }
    } else if (!state.posts.includes(post)) { state.posts.push(post); save(); }
    if (ready()) close();
    for (const event of events) removeEventListener(event, read);
    document.removeEventListener('visibilitychange',read);
  }
  const events = ['scroll','resize','load','pageshow'];
  if (article && post && (trackIndex()===6 || !state.posts.includes(post))) {
    for (const event of events) addEventListener(event, read, {passive:true});
    document.addEventListener('visibilitychange',read);
    read();
  }
})();

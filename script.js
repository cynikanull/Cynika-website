'use strict';
const nav = document.querySelector('.main-nav');
const links = [...nav.querySelectorAll('a')];
// Responsive disclosure navigation: desktop links remain visible; mobile uses a three-bar toggle.
const header = document.querySelector('.site-header');
const menuToggle = document.querySelector('.menu-toggle');
const mobileMenu = window.matchMedia('(max-width: 720px)');
function setMenuOpen(open) {
  const expanded = open && mobileMenu.matches;
  header.classList.toggle('menu-open', expanded);
  menuToggle.setAttribute('aria-expanded', String(expanded));
  menuToggle.setAttribute('aria-label', expanded ? 'メニューを閉じる' : 'メニューを開く');
}
menuToggle.addEventListener('click', () => setMenuOpen(menuToggle.getAttribute('aria-expanded') !== 'true'));
links.forEach(link => link.addEventListener('click', event => {
  if (menuToggle.getAttribute('aria-expanded') !== 'true') return;
  setMenuOpen(false);
  if (event.detail === 0) {
    const target = link.hash ? document.querySelector(link.hash) : null;
    if (target) { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
  }
}));
document.addEventListener('click', event => {
  if (menuToggle.getAttribute('aria-expanded') === 'true' && !header.contains(event.target)) setMenuOpen(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    setMenuOpen(false);
    menuToggle.focus();
  }
});
mobileMenu.addEventListener('change', () => setMenuOpen(false));
setMenuOpen(false);
document.documentElement.classList.add('js-menu');
// Preserve links to the original one-page site.
if (document.body.hasAttribute('data-home-document')) {
  const oldLinks = {'#profile':'about.html', '#about':'about.html', '#music':'music.html', '#terms':'guideline.html', '#guideline':'guideline.html', '#contact':'contact.html', '#news':'news.html', '#news-statice':'news.html#news-statice'};
  function followOldLink() { if (oldLinks[location.hash]) location.replace(oldLinks[location.hash]); }
  window.addEventListener('hashchange', followOldLink);
  followOldLink();
}

// News and Music play in the original thumbnail area, without leaving the site.
function resetInlineVideos(root) {
  for (const button of root.querySelectorAll('.inline-video-play')) {
    const cover = button.parentElement;
    cover.querySelector('.inline-video-frame')?.remove();
    cover.querySelector('.inline-video-notice')?.remove();
    button.hidden = false;
  }
}
for (const button of document.querySelectorAll('.inline-video-play[data-video-id]')) {
  button.addEventListener('click', () => {
    const id = button.dataset.videoId;
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
    const cover = button.parentElement;
    if (cover.querySelector('.inline-video-frame, .inline-video-notice')) return;
    if (location.protocol === 'file:') {
      const notice = document.createElement('div');
      notice.className = 'inline-video-notice';
      notice.setAttribute('role', 'status');
      notice.textContent = 'HTMLを直接開いているため埋め込み再生できません。HTTPサーバー経由で開いてください。';
      cover.append(notice);
      button.hidden = true;
      return;
    }
    const frame = document.createElement('iframe');
    frame.className = 'inline-video-frame';
    frame.src = 'https://www.youtube.com/embed/' + id + '?autoplay=1&playsinline=1';
    frame.title = button.dataset.videoTitle || 'YouTube';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen; web-share';
    frame.allowFullscreen = true;
    cover.append(frame);
    button.hidden = true;
    frame.focus({preventScroll: true});
  });
}

// Load the official YouTube player in a lightbox on the home page.
const featuredLinks = document.querySelectorAll('.featured-video .featured-video-link[data-video-id]');
let videoDialog, videoStage, videoClose, previousVideoLink;
function resetFeaturedVideos() {
  if (!videoDialog) return;
  if (videoDialog.open) videoDialog.close();
  videoStage.replaceChildren();
  document.documentElement.classList.remove('video-dialog-open');
}
if (featuredLinks.length) {
  videoDialog = document.createElement('dialog');
  videoDialog.className = 'video-dialog';
  videoDialog.setAttribute('aria-label', '動画プレーヤー');
  videoClose = document.createElement('button');
  videoClose.type = 'button';
  videoClose.className = 'video-dialog-close';
  videoClose.setAttribute('aria-label', '動画を閉じる');
  videoClose.autofocus = true;
  videoClose.textContent = '×';
  videoStage = document.createElement('div');
  videoStage.className = 'video-dialog-stage';
  videoDialog.append(videoClose, videoStage);
  document.body.append(videoDialog);
  videoClose.addEventListener('click', resetFeaturedVideos);
  videoDialog.addEventListener('click', event => {
    if (event.target === videoDialog) resetFeaturedVideos();
  });
  videoDialog.addEventListener('close', () => {
    videoStage.replaceChildren();
    document.documentElement.classList.remove('video-dialog-open');
    if (previousVideoLink?.getClientRects().length) previousVideoLink.focus({ preventScroll: true });
    previousVideoLink = null;
  });
  for (const link of featuredLinks) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      const id = link.dataset.videoId;
      if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
      event.preventDefault();
      if (videoDialog.open) return;
      previousVideoLink = link;
      videoStage.replaceChildren();
      videoDialog.showModal();
      document.documentElement.classList.add('video-dialog-open');
      if (location.protocol === 'file:') {
        const notice = document.createElement('p');
        notice.className = 'video-dialog-local';
        notice.textContent = 'HTMLファイルを直接開いているため、YouTubeの埋め込み再生ができません。HTTPサーバー経由でサイトを開くと再生できます。';
        videoStage.append(notice);
      } else {
        const frame = document.createElement('iframe');
        frame.src = 'https://www.youtube.com/embed/' + id + '?autoplay=1&playsinline=1';
        frame.title = link.getAttribute('aria-label') || 'YouTube';
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen; web-share';
        frame.allowFullscreen = true;
        videoStage.append(frame);
      }
    });
  }
}

// News archive: newest first, five articles on each page.
(() => {
  const page = document.getElementById('news-page');
  if (!page) return;
  const container = page.querySelector(':scope > .container');
  const articles = Array.from(container.querySelectorAll(':scope > .news-article'));
  if (!articles.length) return;
  const dateOf = article => {
    const date = Date.parse(article.querySelector('time')?.dateTime || '');
    return Number.isNaN(date) ? -Infinity : date;
  };
  articles.sort((a, b) => dateOf(b) - dateOf(a));
  for (const article of articles) container.append(article);
  const pageSize = 5;
  const total = Math.ceil(articles.length / pageSize);
  const nav = document.createElement('nav');
  nav.className = 'news-pagination';
  nav.setAttribute('aria-label', 'Newsのページ');
  container.append(nav);
  const pageHref = number => number === 1 ? '#news' : '#news-page-' + number;
  function currentHash() { return location.hash.slice(1); }
  function render() {
    const hash = currentHash();
    const match = hash.match(/^news-page-(\d+)$/);
    const index = articles.findIndex(article => article.id && article.id === hash);
    const number = match ? Math.min(total, Math.max(1, Number(match[1]))) :
      index >= 0 ? Math.floor(index / pageSize) + 1 : 1;
    for (const [i, article] of articles.entries()) {
      const hidden = Math.floor(i / pageSize) + 1 !== number;
      if (hidden && !article.hidden) resetInlineVideos(article);
      article.hidden = hidden;
    }
    nav.hidden = total <= 1;
    nav.replaceChildren();
    if (total > 1) {
      for (let n = 1; n <= total; n++) {
        const link = document.createElement('a');
        link.href = pageHref(n);
        link.textContent = String(n);
        link.setAttribute('aria-label', n + 'ページ目');
        if (n === number) link.setAttribute('aria-current', 'page');
        nav.append(link);
      }
    }
    if (match || hash === 'news') {
      window.scrollTo({top: 0, behavior: 'instant'});
    } else if (index >= 0) {
      requestAnimationFrame(() => {
        if (!page.hidden) articles[index].scrollIntoView({block: 'start'});
      });
    }
  }
  window.addEventListener('hashchange', render);
  render();
})();

// Sort the home news by ISO date before displaying the latest seven.
const homeNewsList = document.querySelector('.home-news .news-list');
if (homeNewsList) {
  const items = Array.from(homeNewsList.children);
  function newsDate(item) {
    const value = item.querySelector('time')?.getAttribute('datetime') || '';
    const date = Date.parse(value);
    return Number.isNaN(date) ? -Infinity : date;
  }
  items.sort((a, b) => newsDate(b) - newsDate(a));
  for (const item of items) homeNewsList.append(item);
}

// Contact on a static site: prepare a message in the visitor's email app.
(() => {
  const form = document.getElementById('inquiry-form');
  if (!form) return;
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const tel = String(data.get('tel') || '').trim();
    const email = String(data.get('email') || '').trim();
    const comment = String(data.get('comment') || '').trim();
    const body = [
      'NAME: ' + name, 'TEL: ' + (tel || '未入力'), 'EMAIL: ' + email,
      '', 'COMMENT:', comment
    ].join('\r\n');
    const subject = 'Cynika お問い合わせ';
    const url = 'mailto:cynikamusic@gmail.com?subject=' + encodeURIComponent(subject)
      + '&body=' + encodeURIComponent(body);
    document.getElementById('inquiry-note').textContent =
      'メールアプリで内容をご確認のうえ、送信してください。';
    location.href = url;
  });
})();


(() => {
 const root = document.documentElement;
 const fine = matchMedia('(hover: hover) and (pointer: fine)');
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const make = (tag,id) => { const el=document.createElement(tag); el.id=id; return el; };
 const dust=make('canvas','ocean-dust'), shade=make('div','ocean-shade'), glow=make('div','ocean-glow'), cursor=make('div','ocean-cursor');
 for (const el of [dust,shade,glow,cursor]) { el.setAttribute('aria-hidden','true');document.body.append(el); }
 const toggle=make('button','ocean-light-switch'); toggle.type='button';
 toggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/></svg>';
 document.body.append(toggle);
 let enabled=true, x=innerWidth*.48, y=innerHeight*.42, pointerInside=false;
 function mode() {
   root.classList.toggle('ocean-active', enabled && fine.matches);
   toggle.setAttribute('aria-pressed',String(!enabled));
   toggle.setAttribute('aria-label',enabled?'探索ライトを解除して全体を表示':'探索ライトを有効化');
   toggle.title=toggle.getAttribute('aria-label');
 }
 function position(px,py) {
   x=px;y=py;root.style.setProperty('--beam-x',x+'px');root.style.setProperty('--beam-y',y+'px');
 }
 mode();position(x,y);
 toggle.addEventListener('click',()=>{enabled=!enabled;mode();});
 fine.addEventListener('change',mode);
 window.addEventListener('pointermove',e=>{
   if(e.pointerType==='touch'||!fine.matches) return;
   const content=!!e.target.closest?.('main') && !e.target.closest('iframe, .inline-video-frame');
   pointerInside=content;
   root.classList.toggle('ocean-pointer',content);
   const reading=!!e.target.closest?.('.inline-video-frame,.inline-video-notice') || !!document.activeElement?.matches('input,textarea');
   root.classList.toggle('ocean-reading',reading);
   position(e.clientX,e.clientY);
 },{passive:true});
 document.documentElement.addEventListener('pointerleave',()=>{pointerInside=false;root.classList.remove('ocean-pointer');});
 document.addEventListener('focusin',e=>{
   const target=e.target;
   if(target.matches?.('input,textarea,iframe')) root.classList.add('ocean-reading');
   if(target.closest?.('main') && target.matches(':focus-visible')) {
     const r=target.getBoundingClientRect();
     position(r.left+r.width/2, r.top+r.height/2);
     root.classList.remove('ocean-pointer');
   }
 });
 document.addEventListener('focusout',()=>root.classList.remove('ocean-reading'));
 // Leaving the input explicitly ends editing and restores the exploration cursor.
 document.addEventListener('pointerdown',e=>{
   if(e.pointerType==='touch'||!fine.matches) return;
   const active=document.activeElement;
   const editing=!!active?.matches('#inquiry-form input, #inquiry-form textarea');
   const label=e.target.closest?.('label');
   const entering=!!e.target.closest?.('#inquiry-form input, #inquiry-form textarea') ||
       !!label?.control?.matches('#inquiry-form input, #inquiry-form textarea');
   if(editing && !entering) {
     active.blur();
     root.classList.remove('ocean-reading');
     const content=!!e.target.closest?.('main') && !e.target.closest('iframe,.inline-video-frame');
     root.classList.toggle('ocean-pointer',content);
     position(e.clientX,e.clientY);
   }
 },true);
 window.addEventListener('hashchange',()=>{root.classList.remove('ocean-reading');});
 // Suspend the shade for active video controls.
 const videoObserver=new MutationObserver(()=>{
   const active=[...document.querySelectorAll('.inline-video-frame,.inline-video-notice')].some(v=>v.getClientRects().length);
   root.classList.toggle('ocean-video-playing',active);
 });
 videoObserver.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
 // A sparse field of slow-floating marine snow. Visibility increases inside the beam.
 const ctx=dust.getContext('2d');
 let w=0,h=0,particles=[],last=0;
 function resize() {
    w=innerWidth;h=innerHeight;const dpr=Math.min(devicePixelRatio||1,1.5);
    dust.width=Math.round(w*dpr);dust.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    particles=Array.from({length:Math.min(150,Math.round(w*h/10500))},()=>({x:Math.random()*w,y:Math.random()*h,r:Math.random()*1.2+.28,v:Math.random()*8+2,phase:Math.random()*6.28}));
    position(Math.min(x,w),Math.min(y,h));
 }
 function frame(t) {
   if (!reduced.matches && !document.hidden) {
     const dt=Math.min((t-last)/1000,.05);ctx.clearRect(0,0,w,h);
     const radius=Math.max(210,Math.min(w*.23,355));
     for(const p of particles) {
        p.y-=p.v*dt;p.x+=Math.sin(t*.0003+p.phase)*dt*4;
        if(p.y< -4){p.y=h+4;p.x=Math.random()*w;} if(p.x<0)p.x=w;if(p.x>w)p.x=0;
        const d=Math.hypot(p.x-x,p.y-y);
        const illumination=!enabled||!fine.matches? .4:Math.max(0,1-d/radius);
        ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
        ctx.fillStyle='rgba(121,199,235,'+(.075+.48*illumination)+')';ctx.fill();
     }
   }
   last=t;requestAnimationFrame(frame);
 }
 resize();window.addEventListener('resize',resize);requestAnimationFrame(frame);
})();


// Content and language navigation remain available without JavaScript.
const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');
const jumpLinks = [...nav.querySelectorAll('a')];
const sections = jumpLinks.map(a => document.querySelector(a.hash));
const language = document.querySelector('.language');
const otherPage = language.getAttribute('href');
document.documentElement.classList.add('js');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('is-open', open);
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('is-open')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', e => {
  if (!document.querySelector('.bar').contains(e.target)) setMenu(false);
});
const wide = matchMedia('(min-width: 960px)');
wide.addEventListener('change', () => setMenu(false));

let current;
function updateSection() {
  const position = document.querySelector('.topbar').offsetHeight + 90;
  let index = sections.reduce((active, section, i) => section.getBoundingClientRect().top < position ? i : active, -1);
  if (scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2) index = sections.length - 1;
  if (index === current) return;
  current = index;
  jumpLinks.forEach((a, i) => {
    if (i === index) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
  language.setAttribute('href', otherPage + (index < 0 ? '' : jumpLinks[index].hash));
}
window.addEventListener('scroll', updateSection, {passive: true});
window.addEventListener('resize', updateSection);
window.addEventListener('pageshow', updateSection);
document.querySelector('details').addEventListener('toggle', updateSection);
updateSection();
// Local files open directly in a PDF viewer. Hosted pages offer a download.
if (location.protocol === 'file:') {
  const cv = document.querySelector('.download');
  cv.removeAttribute('download');
  cv.target = '_blank';
  cv.rel = 'noopener';
  cv.lastChild.textContent = document.documentElement.lang === 'en' ? 'View CV' : '查看简历';
}
const courses = document.querySelector('details');
let wasOpen;
window.addEventListener('beforeprint', () => {
  wasOpen = courses.open;
  courses.open = true;
  document.querySelectorAll('.figure').forEach(a => {
    a.dataset.original = a.getAttribute('href');
    a.removeAttribute('href');
  });
});
window.addEventListener('afterprint', () => {
  courses.open = wasOpen;
  document.querySelectorAll('.figure').forEach(a => {
    a.setAttribute('href', a.dataset.original);
    delete a.dataset.original;
  });
});

// Fetch full figures smoothly with caching, preloading, and zero stale-image flash.
const viewer = document.querySelector('.viewer');
if (viewer && typeof viewer.showModal === 'function') {
  const caption = viewer.querySelector('#figure-caption');
  const image = viewer.querySelector('img');
  const heading = viewer.querySelector('#figure-title');
  const source = viewer.querySelector('.caption-line a');
  const original = viewer.querySelector('.full-image');
  const panels = viewer.querySelector('.panels');

  image.decoding = 'async';
  const preloadCache = new Map();
  let loadToken = 0;

  function preloadFigure(url) {
    if (!url || preloadCache.has(url)) return preloadCache.get(url);
    const entry = { ready: false, promise: null };
    const img = new Image();
    img.decoding = 'async';
    entry.promise = new Promise(resolve => {
      const done = () => {
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {}).finally(() => { entry.ready = true; resolve(); });
        } else {
          entry.ready = true;
          resolve();
        }
      };
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', () => resolve(), { once: true });
    });
    img.src = url;
    preloadCache.set(url, entry);
    return entry;
  }

  function getPaperFigureUrls(paper, firstOnly = false) {
    const btns = [...paper.querySelector('template').content.querySelectorAll('button[data-file]')];
    return (firstOnly ? btns.slice(0, 1) : btns).map(b => b.dataset.file).filter(Boolean);
  }

  function showFigure(selected) {
    const {file, number, info, source: href} = selected.dataset;
    for (const button of panels.children) {
      button.setAttribute('aria-pressed', String(button === selected));
    }
    const prefix = document.createElement('strong');
    prefix.textContent = number;
    caption.replaceChildren(prefix, ' ', info);
    original.href = file;
    image.alt = info;
    source.hidden = !href;
    if (href) source.href = href;
    else source.removeAttribute('href');

    const token = ++loadToken;
    const cached = preloadFigure(file);
    if (cached && cached.ready) {
      original.classList.remove('is-loading');
      image.src = file;
      image.classList.add('is-ready');
      return;
    }

    image.classList.remove('is-ready');
    original.classList.add('is-loading');
    const loader = cached ? cached.promise : Promise.resolve();
    loader.then(() => {
      if (token !== loadToken) return;
      image.src = file;
      const reveal = () => {
        if (token !== loadToken) return;
        original.classList.remove('is-loading');
        image.classList.add('is-ready');
      };
      if (typeof image.decode === 'function') image.decode().then(reveal, reveal);
      else reveal();
    });
  }

  panels.addEventListener('click', e => {
    const selected = e.target.closest('button');
    if (selected) showFigure(selected);
  });
  viewer.addEventListener('keydown', e => {
    if (panels.hidden || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const buttons = [...panels.children];
    const current = buttons.findIndex(btn => btn.getAttribute('aria-pressed') === 'true');
    const next = buttons[(current + buttons.length + (e.key === 'ArrowLeft' ? -1 : 1)) % buttons.length];
    next.focus();
    showFigure(next);
  });

  const thumbs = [...document.querySelectorAll('.figure')];
  thumbs.forEach(thumb => {
    const paper = thumb.closest('.paper');
    const warmFirst = () => getPaperFigureUrls(paper, true).forEach(preloadFigure);
    thumb.addEventListener('pointerenter', warmFirst, { once: true, passive: true });
    thumb.addEventListener('focus', warmFirst, { once: true });
    thumb.addEventListener('touchstart', warmFirst, { once: true, passive: true });

    thumb.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      heading.textContent = paper.querySelector('h3').textContent;
      panels.replaceChildren(paper.querySelector('template').content.cloneNode(true));
      panels.hidden = panels.childElementCount < 2;
      showFigure(panels.firstElementChild);
      viewer.showModal();
      viewer.scrollTop = 0;
      // Quietly preload sibling tabs for instant switching
      getPaperFigureUrls(paper).forEach(preloadFigure);
    });
  });

  // Defer gentle prefetch of primary figures until AFTER window load so hero portrait & fonts get 100% priority
  const saveData = navigator.connection && navigator.connection.saveData;
  if (!saveData) {
    const startIdleWarm = () => {
      const idleWarm = () => thumbs.forEach(t => getPaperFigureUrls(t.closest('.paper'), true).forEach(preloadFigure));
      if ('requestIdleCallback' in window) requestIdleCallback(idleWarm, { timeout: 3000 });
      else setTimeout(idleWarm, 1500);
    };
    if (document.readyState === 'complete') startIdleWarm();
    else window.addEventListener('load', startIdleWarm, { once: true });
  }

  viewer.querySelector('.close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', e => {
    const bounds = viewer.getBoundingClientRect();
    if (e.target === viewer && (e.clientX < bounds.left || e.clientX > bounds.right ||
       e.clientY < bounds.top || e.clientY > bounds.bottom)) viewer.close();
  });
}

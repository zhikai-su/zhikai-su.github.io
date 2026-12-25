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

// Fetch one full figure on demand. Each link also works without scripting.
const viewer = document.querySelector('.viewer');
if (viewer && typeof viewer.showModal === 'function') {
  const caption = viewer.querySelector('#figure-caption');
  const image = viewer.querySelector('img');
  const heading = viewer.querySelector('#figure-title');
  const source = viewer.querySelector('.caption-line a');
  const original = viewer.querySelector('.full-image');
  const panels = viewer.querySelector('.panels');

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
    image.src = file;
    source.hidden = !href;
    if (href) source.href = href;
    else source.removeAttribute('href');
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
  document.querySelectorAll('.figure').forEach(thumb => {
    thumb.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      const paper = thumb.closest('.paper');
      heading.textContent = paper.querySelector('h3').textContent;
      panels.replaceChildren(paper.querySelector('template').content.cloneNode(true));
      panels.hidden = panels.childElementCount < 2;
      showFigure(panels.firstElementChild);
      viewer.showModal();
      viewer.scrollTop = 0;
    });
  });
  viewer.querySelector('.close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', e => {
    const bounds = viewer.getBoundingClientRect();
    if (e.target === viewer && (e.clientX < bounds.left || e.clientX > bounds.right ||
       e.clientY < bounds.top || e.clientY > bounds.bottom)) viewer.close();
  });
}

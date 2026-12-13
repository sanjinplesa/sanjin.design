const root = document.documentElement;
const toggle = document.querySelector('.theme-toggle');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const themeColor = document.querySelector('meta[name="theme-color"]');
const themedFrames = [...document.querySelectorAll('.frame[data-dark-src]')].map(link => ({
  link,
  image: link.querySelector('img'),
  lightSrc: link.href,
  darkSrc: new URL(link.dataset.darkSrc, document.baseURI).href,
}));

function updateTheme() {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : systemTheme.matches;
  themeColor.content = getComputedStyle(root).getPropertyValue('--bg').trim();
  toggle.setAttribute('aria-pressed', String(dark));
  toggle.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
  for (const { link, image, lightSrc, darkSrc } of themedFrames) {
    const src = dark ? darkSrc : lightSrc;
    if (link.href === src) continue;
    link.href = image.src = src;
    if (viewer.open && frames[index] === link) stage.querySelector('img').src = src;
  }
}
toggle.hidden = false;
systemTheme.addEventListener('change', updateTheme);
toggle.addEventListener('click', () => {
  const next = toggle.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark';
  root.dataset.theme = next;
  updateTheme();
  try { localStorage.setItem('sanjin-theme', next); } catch {}
});

const copy = document.querySelector('.copy');
const statusText = document.querySelector('.copy-status');
let resetCopy;
if (navigator.clipboard?.writeText) {
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    const email = document.querySelector('.email a');
    try {
      await navigator.clipboard.writeText(email.textContent);
      copy.classList.add('copied');
      statusText.textContent = 'Copied';
    } catch {
      window.getSelection()?.selectAllChildren(email);
      statusText.textContent = 'Select and copy the address';
    }
    clearTimeout(resetCopy);
    resetCopy = setTimeout(() => {
      copy.classList.remove('copied');
      statusText.textContent = '';
    }, 2200);
  });
}

const viewer = document.querySelector('.lightbox');
const stage = viewer.querySelector('.lightbox-frame');
const caption = viewer.querySelector('#caption');
const controls = viewer.querySelector('.controls');
const counter = controls.querySelector('.counter');
let frames = [];
let index = 0;
updateTheme();

function showFrame(position) {
  index = (position + frames.length) % frames.length;
  const link = frames[index];
  const label = link.dataset.caption;
  let media;
  if (link.dataset.kind === 'video') {
    media = document.createElement('video');
    media.controls = true;
    media.autoplay = true;
    media.playsInline = true;
    media.setAttribute('aria-label', label);
  } else {
    media = new Image();
    media.alt = link.querySelector('img').alt;
  }
  media.src = link.href;
  stage.replaceChildren(media);
  caption.textContent = label;
  controls.hidden = frames.length === 1;
  counter.textContent = (index + 1) + ' / ' + frames.length;
}

for (const gallery of document.querySelectorAll('.shots')) {
  for (const media of gallery.querySelectorAll('img, video')) {
    const hideMissing = () => { media.closest('.frame').hidden = true; };
    if (media instanceof HTMLImageElement ? media.complete && !media.naturalWidth : media.error) hideMissing();
    else media.addEventListener('error', hideMissing, { once: true });
  }
  gallery.addEventListener('click', event => {
    const link = event.target.closest('a.frame');
    if (!link || !viewer.showModal || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    frames = [...gallery.querySelectorAll('a.frame:not([hidden])')];
    showFrame(frames.indexOf(link));
    viewer.showModal();
  });
}

controls.querySelector('.prev').addEventListener('click', () => showFrame(index - 1));
controls.querySelector('.next').addEventListener('click', () => showFrame(index + 1));
viewer.addEventListener('keydown', event => {
  if (frames.length < 2 || event.metaKey || event.altKey || event.ctrlKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    showFrame(index + (event.key === 'ArrowRight' ? 1 : -1));
  }
});
viewer.addEventListener('click', event => {
  if (event.target === viewer || event.target.closest('.close')) viewer.close();
});
viewer.addEventListener('close', () => {
  stage.querySelector('video')?.pause();
  stage.replaceChildren();
  frames = [];
});

const root = document.documentElement;
const clock = document.querySelector('.local-time');
const zagrebTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Zagreb', hour: '2-digit', minute: '2-digit',
});
let clockTimer;
function updateClock() {
  clearTimeout(clockTimer);
  if (document.hidden) return;
  const now = Date.now();
  clock.dateTime = clock.textContent = zagrebTime.format(now);
  clock.hidden = false;
  clockTimer = setTimeout(updateClock, 60000 - now % 60000);
}
document.addEventListener('visibilitychange', updateClock);
updateClock();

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

// This is a one-page site. Send at most one page view per load, only after opt-in.
const analyticsChoice = document.querySelector('#analytics-choice');
const analyticsStatus = document.querySelector('#analytics-status');
const consentBanner = document.querySelector('.consent');
const privacy = document.querySelector('#privacy');
const consentKey = 'sanjin-analytics-v1';
const consentLifetime = 90 * 24 * 60 * 60 * 1000;
let counted = false;

function updateAnalytics(allowed) {
  consentBanner.hidden = allowed !== null;
  analyticsChoice.checked = allowed === true;
  analyticsStatus.textContent = allowed ? 'Analytics on' : 'Analytics off';
  if (!allowed || counted || location.origin !== 'https://sanjin.design') return;

  counted = true;
  // Use Umami's events API without loading a tracker or sending URL parameters.
  fetch('https://analytics.sanjin.design/api/send', {
    method: 'POST',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'event',
      payload: {
        website: 'abaa515c-723d-4477-acb6-b7b26fb9e5e0',
        hostname: location.hostname,
        url: '/',
        title: document.title,
      },
    }),
  }).catch(() => { /* Keep the portfolio usable when analytics is blocked. */ });
}

function readConsent() {
  try {
    const saved = JSON.parse(localStorage.getItem(consentKey));
    if (typeof saved?.allowed === 'boolean' && saved.expires > Date.now()) return saved.allowed;
    if (saved) localStorage.removeItem(consentKey);
  } catch { /* Storage is optional. */ }
  return null;
}

function chooseAnalytics(allowed) {
  try {
    const expires = Date.now() + consentLifetime;
    localStorage.setItem(consentKey, JSON.stringify({ allowed, expires }));
  } catch { /* The choice lasts for this page only. */ }
  updateAnalytics(allowed);
}

if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') {
  analyticsStatus.textContent = 'Analytics off by browser preference';
} else {
  analyticsChoice.closest('label').hidden = false;
  analyticsChoice.addEventListener('change', () => chooseAnalytics(analyticsChoice.checked));
  for (const button of consentBanner.querySelectorAll('button')) {
    button.addEventListener('click', () => chooseAnalytics(button.value === 'accept'));
  }
  consentBanner.querySelector('a').addEventListener('click', () => {
    privacy.open = true;
    privacy.querySelector('summary').focus({ preventScroll: true });
  });
  new ResizeObserver(() => {
    const height = getComputedStyle(consentBanner).position === 'sticky' ? consentBanner.offsetHeight : 0;
    root.style.setProperty('--consent-height', height + 'px');
  }).observe(consentBanner);
  window.addEventListener('storage', event => {
    if (event.key === consentKey || event.key === null) updateAnalytics(readConsent());
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) updateAnalytics(readConsent());
  });
  updateAnalytics(readConsent());
}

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

// The static host returns the whole MP4 for range requests. A local blob
// lets the browser seek through this short demo, even on mobile.
async function loadDemo(video, url) {
  if (location.protocol === 'file:') {
    video.src = url;
    return;
  }
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(response.statusText);
    const blob = await response.blob();
    if (video.isConnected) video.src = URL.createObjectURL(blob);
  } catch {
    if (video.isConnected) video.src = url;
  }
}

function clearStage() {
  const video = stage.querySelector('video');
  if (video) {
    video.pause();
    if (video.src.startsWith('blob:')) URL.revokeObjectURL(video.src);
  }
  stage.replaceChildren();
}

function showFrame(position) {
  clearStage();
  index = (position + frames.length) % frames.length;
  const link = frames[index];
  const label = link.dataset.caption;
  let media;
  if (link.dataset.kind === 'video') {
    media = document.createElement('video');
    media.controls = true;
    media.autoplay = true;
    media.playsInline = true;
    media.poster = link.querySelector('img').src;
    media.setAttribute('aria-label', label);
    loadDemo(media, link.href);
  } else {
    media = new Image();
    media.alt = link.querySelector('img').alt;
    media.src = link.href;
  }
  stage.append(media);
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
  clearStage();
  frames = [];
});

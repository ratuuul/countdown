const CACHE = 'hc-v2-static';
const ASSETS = [
  './',
  './index.html',
  './setup.html',
  './journey.html',
  './milestones.html',
  './memories.html',
  './settings.html',
  './css/root.css',
  './css/main.css',
  './css/setup.css',
  './css/journey.css',
  './css/milestones.css',
  './css/memories.css',
  './css/settings.css',
  './js/store.js',
  './js/countdown.js',
  './js/globe.js',
  './js/particles.js',
  './js/audio.js',
  './js/onboarding.js',
  './js/milestones.js',
  './js/memories.js',
  './js/settings.js',
  './js/index.js',
  './js/journey-page.js',
  './js/cities.js',
  './js/utils.js',
  './manifest.json',
  './assets/icon.svg',
  './assets/icon-mask.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(caches.match(event.request).then((response) => response || fetch(event.request)));
});

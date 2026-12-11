'use strict';

// 배포할 때마다 tools/bump-version.mjs가 이 숫자와 HTML의 ?v= 값을 함께 올린다
const VERSION = 45;
const CACHE = 'last-broad-school-v' + VERSION;
const PREFIX = 'last-broad-school-';
const RUNTIME = ['school.css', 'school-copy.js', 'school.js', 'episode-2.css', 'episode-2-copy.js', 'episode-2.js']
  .map((file) => './' + file + '?v=' + VERSION);
const runtimeUrls = new Set(RUNTIME.map((path) => new URL(path, self.registration.scope).href));
const CORE = [
  './', './index.html', './episode-2.html', ...RUNTIME,
  './media/school-studio.webp', './media/relay-classrooms.webp', './manifest.webmanifest', './ys-install.js', './ys-qr.js', './qr.svg',
  './icons/favicon-32.png', './icons/icon-192.png', './icons/apple-touch-icon.png',
  ...['future-review', 'answer', 'door', 'question', 'answer-tail', 'practice-tail', 'question-tail', 'door-tail', 'hold-reason', 'backup', 'clean', 'student', 'deadline-v6',
    'handoff-live', 'handoff-live-known', 'hold-reason-known', 'backup-restart', 'backup-restart-known', 'close-clean', 'hold-answer', 'close-backup', 'winner-live', 'hold-student', 'winner-backup', 'practice', 'clean-reactions', 'backup-reactions', 'swap-brief', 'ready-yellow', 'ready-blue', 'epilogue-save', 'epilogue-clock', 'teacher-cue', 'classroom-cue', 'teacher-envelope', 'teacher-handoff', 'backup-classroom']
    .map((name) => './audio/school-' + name + '.mp3'),
  './audio/school-yellow-reply.mp3', './audio/school-opening-question.mp3', './audio/school-queue-question.mp3',
  ...['blue', 'yellow', 'hold', 'confirmed-proof', 'confirmed-reply', 'original-yellow', 'split', 'wrong-place', 'missing-board', 'missing-notice', 'old-call', 'tentative-call', 'hold-reply'].map((name) => './audio/field-' + name + '.mp3'),
];

self.addEventListener('install', (event) => event.waitUntil(
  caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting())
));

self.addEventListener('activate', (event) => event.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith(PREFIX) && key !== CACHE)
    .map((key) => caches.delete(key)))).then(() => self.clients.claim())
));

async function refreshRuntime(request) {
  const cache = await caches.open(CACHE);
  const response = await fetch(request, { cache: 'no-store' }).catch(() => null);
  if (!response?.ok) return (await cache.match(request)) ?? response ?? Response.error();
  await cache.put(request, response.clone()).catch(() => {});
  return response;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    const page = url.pathname.endsWith('/episode-2.html') ? './episode-2.html' : './index.html';
    event.respondWith(fetch(request).catch(() => caches.open(CACHE).then((cache) => cache.match(page))));
    return;
  }
  if (runtimeUrls.has(url.href)) {
    event.respondWith(refreshRuntime(request));
    return;
  }
  event.respondWith(caches.open(CACHE).then((cache) => cache.match(request).then((hit) => hit || fetch(request))));
});

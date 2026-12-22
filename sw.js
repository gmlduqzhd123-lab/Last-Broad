'use strict';

// 배포할 때마다 tools/bump-version.mjs가 이 숫자와 HTML의 ?v= 값을 함께 올린다
const VERSION = 48;
const CACHE = 'last-broad-school-v' + VERSION;
const PREFIX = 'last-broad-school-';
// 녹음은 파일 이름을 바꿔 갱신하므로 버전이 올라가도 다시 받지 않는다
const AUDIO_CACHE = 'last-broad-school-audio-1';
// 예전 항구 게임이 쓰던 캐시 (같은 주소의 다른 앱 캐시는 건드리지 않는다)
const LEGACY = (key) => /^last-broad-v\d+$/.test(key) || key === 'last-broad-audio-v1';

const RUNTIME = ['school.css', 'school-copy.js', 'school.js', 'screen.js', 'episode-2.css', 'episode-2-copy.js', 'episode-2.js']
  .map((file) => './' + file + '?v=' + VERSION);
const runtimeUrls = new Set(RUNTIME.map((path) => new URL(path, self.registration.scope).href));
const SHELL = [
  './', './index.html', './episode-2.html', ...RUNTIME,
  './media/school-studio.webp', './media/relay-classrooms.webp', './manifest.webmanifest', './ys-install.js', './ys-qr.js', './qr.svg', './qr-episode-2.svg',
  './icons/favicon-32.png', './icons/icon-192.png', './icons/apple-touch-icon.png',
];

// 에피소드에 처음 들어갈 때 그 에피소드 녹음만 미리 받는다 (첫 방문 데이터 절약)
const EPISODE_AUDIO = {
  school: [
    'future-review', 'opening-question', 'answer', 'door', 'question', 'answer-tail', 'practice-tail', 'question-tail', 'door-tail',
    'hold-reason', 'backup', 'clean', 'student', 'deadline-v6', 'handoff-live', 'handoff-live-known', 'hold-reason-known',
    'backup-restart', 'backup-restart-known', 'close-clean', 'hold-answer', 'close-backup', 'winner-live', 'hold-student',
    'winner-backup', 'practice', 'clean-reactions', 'backup-reactions', 'swap-brief', 'ready-yellow', 'ready-blue',
    'epilogue-save', 'epilogue-clock', 'teacher-cue', 'classroom-cue', 'teacher-envelope', 'teacher-handoff',
    'backup-classroom', 'yellow-reply', 'queue-question',
  ].map((name) => './audio/school-' + name + '.mp3'),
  field: [
    'blue', 'yellow', 'hold', 'confirmed-proof', 'confirmed-reply', 'original-yellow', 'split', 'wrong-place',
    'missing-board', 'missing-notice', 'old-call', 'tentative-call', 'hold-reply',
  ].map((name) => './audio/field-' + name + '.mp3'),
};
const absolute = (path) => new URL(path, self.registration.scope).href;
const knownAudio = new Set(Object.values(EPISODE_AUDIO).flat().map(absolute));

self.addEventListener('install', (event) => event.waitUntil(
  caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
));

self.addEventListener('activate', (event) => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys
    .filter((key) => (key.startsWith(PREFIX) && key !== CACHE && key !== AUDIO_CACHE) || LEGACY(key))
    .map((key) => caches.delete(key)));
  // 더 이상 쓰지 않는 녹음은 지운다
  const audio = await caches.open(AUDIO_CACHE);
  await Promise.all((await audio.keys()).filter((request) => !knownAudio.has(request.url)).map((request) => audio.delete(request)));
  await self.clients.claim();
})()));

async function cacheEpisodeAudio(episode) {
  const cache = await caches.open(AUDIO_CACHE);
  await Promise.allSettled(EPISODE_AUDIO[episode].map(async (path) => {
    if (await cache.match(path)) return;
    const response = await fetch(path);
    if (response.status === 200) await cache.put(path, response);
  }));
}

async function refreshRuntime(request) {
  const cache = await caches.open(CACHE);
  const response = await fetch(request, { cache: 'no-store' }).catch(() => null);
  if (!response?.ok) return (await cache.match(request)) ?? response ?? Response.error();
  await cache.put(request, response.clone()).catch(() => {});
  return response;
}

async function audioResponse(request) {
  const cache = await caches.open(AUDIO_CACHE);
  const hit = await cache.match(request.url);
  if (hit) return hit;
  const response = await fetch(request);
  // 구간 요청(206)은 캐시에 넣을 수 없으니 전체 응답(200)만 저장한다
  if (response.status === 200) await cache.put(request.url, response.clone()).catch(() => {});
  return response;
}

// 첫 방문에는 페이지가 서비스 워커보다 먼저 열리므로, 준비되면 페이지가 직접 요청한다
self.addEventListener('message', (event) => {
  const episode = event.data?.cacheEpisode;
  if (EPISODE_AUDIO[episode]) event.waitUntil(cacheEpisodeAudio(episode).catch(() => {}));
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    const fieldDay = url.pathname.endsWith('/episode-2.html');
    const page = fieldDay ? './episode-2.html' : './index.html';
    event.respondWith(fetch(request).catch(() => caches.open(CACHE).then((cache) => cache.match(page))));
    event.waitUntil(cacheEpisodeAudio(fieldDay ? 'field' : 'school').catch(() => {}));
    return;
  }
  if (runtimeUrls.has(url.href)) {
    event.respondWith(refreshRuntime(request));
    return;
  }
  if (knownAudio.has(url.href)) {
    event.respondWith(audioResponse(request));
    return;
  }
  event.respondWith(caches.open(CACHE).then((cache) => cache.match(request).then((hit) => hit || fetch(request))));
});

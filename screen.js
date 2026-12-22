'use strict';

// 1화·2화 공통 화면 도우미
// - 메뉴: 바깥을 누르거나 Esc를 누르면 닫는다.
// - 전체 화면: 교실 전자칠판·TV처럼 큰 화면에서는 전체 화면일 때 화면 전체를 키운다.
(() => {
  const root = document.documentElement;

  document.addEventListener('pointerdown', (event) => {
    for (const menu of document.querySelectorAll('details.menu[open]')) {
      if (!menu.contains(event.target)) menu.open = false;
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const menu = document.querySelector('details.menu[open]');
    if (!menu || document.querySelector('dialog[open]')) return;
    menu.open = false;
    menu.querySelector('summary')?.focus();
  });

  const buttons = [...document.querySelectorAll('[data-fullscreen]')];
  const browserFullscreen = matchMedia('(display-mode: fullscreen)');
  const canRequest = Boolean(document.fullscreenEnabled && root.requestFullscreen);
  // 1400×800 화면이 기준: 1920×1080이면 약 1.35배, 4K(3840×2160)면 2배
  const BASE = { width: 1400, height: 800 };

  function fit() {
    const full = Boolean(document.fullscreenElement) || browserFullscreen.matches;
    const zoom = full ? Math.min(2, innerWidth / BASE.width, innerHeight / BASE.height) : 1;
    if (zoom >= 1.1) {
      root.dataset.board = 'true';
      root.style.setProperty('--board-zoom', zoom.toFixed(2));
    } else {
      delete root.dataset.board;
      root.style.removeProperty('--board-zoom');
    }
    for (const button of buttons) {
      button.hidden = !canRequest;
      button.setAttribute('aria-pressed', String(Boolean(document.fullscreenElement)));
    }
  }

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const menu = button.closest('details.menu');
      if (menu) {
        menu.open = false;
        menu.querySelector('summary')?.focus(); // 닫힌 메뉴 안에 포커스가 남지 않게
      }
      const change = document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen({ navigationUI: 'hide' });
      change?.catch?.(() => {});
    });
  }
  document.addEventListener('fullscreenchange', fit);
  browserFullscreen.addEventListener?.('change', fit);
  addEventListener('resize', fit);
  fit();
})();

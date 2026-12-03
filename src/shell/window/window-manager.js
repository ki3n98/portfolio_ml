import { closeStartMenu } from '../taskbar/start-menu.js';

export const WINDOW_IDS = ['portfolio', 'hero', 'experience', 'projects', 'contact', 'resume', 'paint', 'notepad', 'calculator', 'my-computer', 'my-documents', 'my-pictures'];
export const windowEls = {};
WINDOW_IDS.forEach(id => {
  windowEls[id] = document.querySelector(`.window[data-window="${id}"]`);
});

let topZ = 10;

// Closed windows drop out of the taskbar; minimized ones are only hidden.
const closedWindows = new Set(WINDOW_IDS);

// Authored --win-* values (calc()/vw survive) to restore on un-maximize.
const maximizedState = {};

export function revealFadeInsWithin(win) {
  win.querySelectorAll('.fade-in:not(.visible)').forEach(el => el.classList.add('visible'));
}

export function isTopWindow(id) {
  let topId = null;
  let topZVal = -1;
  WINDOW_IDS.forEach(wid => {
    const w = windowEls[wid];
    if (!w || w.hidden) return;
    const z = parseFloat(getComputedStyle(w).getPropertyValue('--win-z')) || 0;
    if (z > topZVal) {
      topZVal = z;
      topId = wid;
    }
  });
  return topId === id;
}

export function focusWindow(id) {
  const win = windowEls[id];
  if (!win) return;
  topZ += 1;
  win.style.setProperty('--win-z', String(topZ));
  WINDOW_IDS.forEach(wid => windowEls[wid].setAttribute('aria-focused', wid === id ? 'true' : 'false'));
  updateTaskbar();
}

export function openWindow(id) {
  const win = windowEls[id];
  if (!win) return;
  win.hidden = false;
  closedWindows.delete(id);
  focusWindow(id);
  revealFadeInsWithin(win);
  closeStartMenu();
  updateTaskbar();
  win.dispatchEvent(new CustomEvent('windowopened'));
}

export function minimizeWindow(id) {
  const win = windowEls[id];
  if (!win) return;
  win.hidden = true;
  updateTaskbar();
}

export function closeWindow(id) {
  const win = windowEls[id];
  if (!win) return;
  win.hidden = true;
  closedWindows.add(id);
  updateTaskbar();
  // Fired last so a throwing listener can't leave the taskbar out of sync.
  win.dispatchEvent(new CustomEvent('windowclosed'));
}

export function toggleMaximize(id) {
  const win = windowEls[id];
  if (!win || win.classList.contains('window--fullscreen')) return;
  if (win.classList.contains('window--maximized')) {
    win.classList.remove('window--maximized');
    const saved = maximizedState[id];
    if (saved) {
      win.style.setProperty('--win-left', saved.left);
      win.style.setProperty('--win-top', saved.top);
      win.style.setProperty('--win-w', saved.w);
      win.style.setProperty('--win-h', saved.h);
      delete maximizedState[id];
    }
  } else {
    maximizedState[id] = {
      left: win.style.getPropertyValue('--win-left'),
      top: win.style.getPropertyValue('--win-top'),
      w: win.style.getPropertyValue('--win-w'),
      h: win.style.getPropertyValue('--win-h'),
    };
    win.classList.add('window--maximized');
  }
  focusWindow(id);
}

export function toggleOrFocusWindow(id) {
  const win = windowEls[id];
  if (!win) return;
  if (win.hidden) openWindow(id);
  else focusWindow(id);
}

const navWindows = document.getElementById('nav-windows');
const taskbarBtns = {};

export function updateTaskbar() {
  WINDOW_IDS.forEach(id => {
    const btn = taskbarBtns[id];
    const win = windowEls[id];
    if (!btn || !win) return;
    btn.hidden = closedWindows.has(id);
    btn.classList.toggle('active', !win.hidden && isTopWindow(id));
  });
}

export function initWindowManager() {
  if (navWindows) {
    WINDOW_IDS.forEach(id => {
      const win = windowEls[id];
      if (!win) return;
      const title = win.querySelector('.window__title')?.textContent || id;
      const iconUrl = win.querySelector('.window__titlebar-icon')?.style.getPropertyValue('--icon-url') || 'none';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'taskbar-btn';
      btn.dataset.window = id;
      btn.hidden = true;
      btn.innerHTML = '<span class="taskbar-btn__icon" aria-hidden="true"></span><span class="taskbar-btn__label"></span>';
      btn.firstChild.style.setProperty('--icon-url', iconUrl);
      btn.lastChild.textContent = title;
      btn.addEventListener('click', () => {
        if (win.hidden) {
          openWindow(id);
        } else if (isTopWindow(id)) {
          minimizeWindow(id);
        } else {
          focusWindow(id);
        }
      });
      navWindows.appendChild(btn);
      taskbarBtns[id] = btn;
    });
  }

  // Desktop icons render after this runs and wire their own open behavior.
  document.querySelectorAll('[data-window]').forEach(el => {
    if (el.classList.contains('window')) return;
    el.addEventListener('click', (e) => {
      e.preventDefault();
      toggleOrFocusWindow(el.dataset.window);
    });
  });

  document.querySelectorAll('[data-open-window]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      if (el.dataset.closeWindow) closeWindow(el.dataset.closeWindow);
      toggleOrFocusWindow(el.dataset.openWindow);
    });
  });

  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const win = btn.closest('.window');
      if (win) closeWindow(win.dataset.window);
    });
  });

  document.querySelectorAll('[data-minimize]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const win = btn.closest('.window');
      if (win) minimizeWindow(win.dataset.window);
    });
  });

  document.querySelectorAll('[data-maximize]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const win = btn.closest('.window');
      if (win) toggleMaximize(win.dataset.window);
    });
  });

  // href="#<windowId>" links (e.g. GD info panel cross-links) open that window.
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute('href').slice(1);
    if (WINDOW_IDS.includes(id)) {
      e.preventDefault();
      toggleOrFocusWindow(id);
    }
  });

  Object.values(windowEls).forEach(win => {
    if (win) win.addEventListener('pointerdown', () => focusWindow(win.dataset.window));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const topId = WINDOW_IDS.find(id => !windowEls[id]?.hidden && isTopWindow(id));
    if (topId) closeWindow(topId);
  });

  WINDOW_IDS.forEach(id => {
    const win = windowEls[id];
    if (!win) return;
    if (win.dataset.defaultOpen === 'true') {
      win.hidden = false;
      closedWindows.delete(id);
      focusWindow(id);
      revealFadeInsWithin(win);
    } else {
      win.hidden = true;
    }
  });
}

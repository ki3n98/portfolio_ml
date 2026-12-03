// Target-agnostic engine: callers pass an item array (null = divider, item with
// submenu = parent, item with id = leaf) and register leaf actions by id.

import { escapeHtml } from '../../shared/utils.js';

let registry = {};

export function registerContextAction(id, fn) {
  registry[id] = fn;
}

export function openContextMenu({ x, y, items, target }) {
  closeContextMenu();
  const menu = createMenu(items, target || 'Menu');
  document.body.appendChild(menu);
  positionRoot(menu, x, y);
  bindInteractions(menu, items);
}

export function closeContextMenu() {
  openSubEl?.remove();
  openSubEl = null;
  keptOpenId  = null;
  kbMenu = null;
  kbIndex = -1;
  const m = document.getElementById('context-menu');
  if (!m) return;
  if (m._ctxClose)    document.removeEventListener('mousedown', m._ctxClose);
  if (m._ctxEsc)      window.removeEventListener('keydown', m._ctxEsc, { capture: true });
  if (m._ctxKeys)     window.removeEventListener('keydown', m._ctxKeys);
  if (m._ctxResize)   window.removeEventListener('resize', m._ctxResize);
  if (m._ctxMenuLeave) m.removeEventListener('mouseleave', m._ctxMenuLeave);
  if (m.parentNode) m.remove();
}

export function isContextMenuOpen() {
  return document.getElementById('context-menu') !== null;
}

function makeItemDOM(item) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'context-menu__item';
  btn.setAttribute('role', 'menuitem');
  btn.innerHTML = escapeHtml(item.label);

  if (item.checked) {
    btn.classList.add('context-menu__item--checked');
    btn.setAttribute('aria-checked', 'true');
    const bullet = document.createElement('span');
    bullet.className = 'context-menu__check';
    bullet.setAttribute('aria-hidden', 'true');
    bullet.textContent = '\u25CF';
    btn.insertBefore(bullet, btn.firstChild);
  }
  if (item.disabled) {
    btn.classList.add('context-menu__item--disabled');
    btn.setAttribute('aria-disabled', 'true');
    btn.disabled = true;
  }
  if (item.submenu) {
    btn.classList.add('context-menu__item--parent');
    btn.setAttribute('aria-haspopup', 'true');
    const arrow = document.createElement('span');
    arrow.className = 'context-menu__arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '\u25B6';
    btn.appendChild(arrow);
    btn.dataset.submenu = JSON.stringify(item.submenu);
    btn.dataset.parentFor = item.label;
  } else {
    btn.dataset.menuId = item.id;
  }
  return btn;
}

function createMenu(items, ariaLabel) {
  const menu = document.createElement('div');
  menu.id = 'context-menu';
  menu.className = 'context-menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', ariaLabel);
  markCheckable(menu, items);

  items.forEach(item => {
    if (item === null) {
      const d = document.createElement('div');
      d.className = 'context-menu__divider';
      d.setAttribute('role', 'separator');
      menu.appendChild(d);
    } else {
      menu.appendChild(makeItemDOM(item));
    }
  });
  return menu;
}

function markCheckable(menu, items) {
  if (items.some(item => item && item.checked)) menu.classList.add('context-menu--checkable');
}

function positionRoot(el, x, y) {
  const w = el.offsetWidth, h = el.offsetHeight;
  const maxX = innerWidth  - w - 2, maxY = innerHeight - h - 2;
  el.style.left = `${Math.max(2, Math.min(x, maxX))}px`;
  el.style.top  = `${Math.max(2, Math.min(y, maxY))}px`;
}

function positionSubmenu(sub, parentEl) {
  const pr = parentEl.getBoundingClientRect();
  let left = pr.right - 2;
  if (left + sub.offsetWidth > innerWidth - 2) {
    left = pr.left - sub.offsetWidth + 2;
  }
  let top = pr.top - 2;
  if (top + sub.offsetHeight > innerHeight - 2) {
    top = innerHeight - sub.offsetHeight - 2;
  }
  sub.style.left = `${left}px`;
  sub.style.top  = `${Math.max(2, top)}px`;
}

let hoverTimer = null, hoverTargetId = null;
let openSubEl   = null;
let keptOpenId  = null;

function buildSubmenu(parentId, data, parentEl) {
  const sub = document.createElement('div');
  sub.className = 'context-menu context-menu--submenu';
  sub.id = 'context-submenu';
  sub.setAttribute('role', 'menu');
  sub.dataset.submenuFor = parentId;
  markCheckable(sub, data);

  data.forEach(item => {
    if (item === null) {
      const d = document.createElement('div');
      d.className = 'context-menu__divider';
      d.setAttribute('role', 'separator');
      sub.appendChild(d);
    } else {
      sub.appendChild(makeItemDOM(item));
    }
  });

  bindLeafClicks(sub);
  document.body.appendChild(sub);
  positionSubmenu(sub, parentEl);
  return sub;
}

function closeSubmenu() {
  openSubEl?.remove();
  openSubEl = null;
  keptOpenId = null;
}

// Submenus are separate nodes on <body>, so keyboard state tracks whichever
// menu node owns the highlight.
let kbMenu  = null;
let kbIndex = -1;

function menuItems(node) {
  if (!node) return [];
  return [...node.children].filter(el => el.classList.contains('context-menu__item'));
}

function highlight(node, index) {
  const items = menuItems(node);
  if (!items.length) return;
  kbMenu = node;
  kbIndex = ((index % items.length) + items.length) % items.length;
  items.forEach((el, i) => el.classList.toggle('context-menu__item--hot', i === kbIndex));
}

function hotItem() {
  return kbIndex < 0 ? null : menuItems(kbMenu)[kbIndex] || null;
}

function openSubmenuFrom(btn) {
  const pid  = btn.dataset.parentFor;
  if (openSubEl && openSubEl.dataset.submenuFor === pid) return openSubEl;
  openSubEl?.remove();
  openSubEl = buildSubmenu(pid, JSON.parse(btn.dataset.submenu), btn);
  keptOpenId = pid;
  return openSubEl;
}

function activateItem(btn) {
  if (!btn || btn.disabled) return;
  if (btn.dataset.submenu) {
    highlight(openSubmenuFrom(btn), 0);
    return;
  }
  const fn = registry[btn.dataset.menuId];
  closeContextMenu();
  if (fn) fn();
}

function onMenuKeyDown(e) {
  const root = document.getElementById('context-menu');
  if (!root) return;
  // A submenu that got closed (mouse, hover-leave) hands focus back to the root.
  if (!kbMenu || !document.contains(kbMenu)) { kbMenu = root; kbIndex = -1; }
  const items = menuItems(kbMenu);
  const step = dir => highlight(kbMenu, kbIndex < 0 ? (dir > 0 ? 0 : items.length - 1) : kbIndex + dir);

  switch (e.key) {
    case 'ArrowDown': step(1); break;
    case 'ArrowUp':   step(-1); break;
    case 'Home':      highlight(kbMenu, 0); break;
    case 'End':       highlight(kbMenu, menuItems(kbMenu).length - 1); break;
    case 'ArrowRight': {
      const item = hotItem();
      if (!item) highlight(kbMenu, 0);
      else if (item.dataset.submenu) highlight(openSubmenuFrom(item), 0);
      break;
    }
    case 'ArrowLeft': {
      if (!kbMenu.classList.contains('context-menu--submenu')) return;
      const pid = kbMenu.dataset.submenuFor;
      const parentBtn = menuItems(root).find(el => el.dataset.parentFor === pid);
      closeSubmenu();
      kbMenu = root;
      kbIndex = -1;
      highlight(root, menuItems(root).indexOf(parentBtn));
      break;
    }
    case 'Enter':
      activateItem(hotItem());
      break;
    default:
      return;
  }
  e.preventDefault();
}

function bindLeafClicks(node) {
  node.querySelectorAll('.context-menu__item:not(.context-menu__item--parent)')
  .forEach(li => {
    li.addEventListener('click', e => {
      e.stopPropagation();
      const fn = registry[li.dataset.menuId];
      if (fn) fn();
      closeContextMenu();
    });
  });
}

function bindInteractions(menu, items) {
  const parentBtns = menu.querySelectorAll('.context-menu__item--parent');

  parentBtns.forEach(btn => {
    const pid  = btn.dataset.parentFor;
    const data = JSON.parse(btn.dataset.submenu);

    btn.addEventListener('click', e => {
      e.stopPropagation();
      if (openSubEl && openSubEl.dataset.submenuFor === pid) {
        closeSubmenu();
      } else if (keptOpenId === pid) {
        closeSubmenu();
        openSubEl   = buildSubmenu(pid, data, btn);
        keptOpenId  = pid;
      } else {
        openSubEl?.remove();
        openSubEl   = buildSubmenu(pid, data, btn);
        keptOpenId  = pid;
      }
    });

    btn.addEventListener('mouseenter', () => {
      clearTimeout(hoverTimer);
      if (openSubEl?.dataset.submenuFor === pid) return;
      // Switching between parents opens immediately, no hover delay.
      if (openSubEl && keptOpenId) {
        openSubEl.remove();
        openSubEl   = buildSubmenu(pid, data, btn);
        keptOpenId  = pid;
        return;
      }
      hoverTimer = setTimeout(() => {
        if (openSubEl && openSubEl.dataset.submenuFor !== pid) return;
        if (!openSubEl) {
          openSubEl = buildSubmenu(pid, data, btn);
          keptOpenId = null;
        }
      }, 150);
      hoverTargetId = pid;
    });

    btn.addEventListener('mouseleave', e => {
      const rel = e.relatedTarget;
      if (openSubEl && (rel === openSubEl || openSubEl.contains(rel))) return;
      if (rel?.classList?.contains('context-menu__item--parent')) return;
      if (hoverTargetId === pid && keptOpenId !== pid) {
        closeSubmenu();
      }
    });
  });

  bindLeafClicks(menu);

  const onMenuLeave = e => {
    if (openSubEl && (e.relatedTarget === openSubEl || openSubEl.contains(e.relatedTarget))) return;
    if (hoverTargetId && keptOpenId !== hoverTargetId) closeSubmenu();
  };
  menu.addEventListener('mouseleave', onMenuLeave);

  const docClose = e => {
    const m = document.getElementById('context-menu');
    if (!m) return;
    if (m.contains(e.target) || (openSubEl && openSubEl.contains(e.target))) return;
    closeContextMenu();
  };
  document.addEventListener('mousedown', docClose);

  const capEsc = e => {
    if (e.key !== 'Escape') return;
    e.stopImmediatePropagation();
    closeContextMenu();
  };
  window.addEventListener('keydown', capEsc, { capture: true });

  window.addEventListener('keydown', onMenuKeyDown);

  const onClose = () => closeContextMenu();
  window.addEventListener('resize', onClose);

  menu._ctxClose   = docClose;
  menu._ctxEsc     = capEsc;
  menu._ctxKeys    = onMenuKeyDown;
  menu._ctxResize  = onClose;
  menu._ctxMenuLeave = onMenuLeave;
}

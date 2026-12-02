// Desktop right-click menus: the wallpaper menu (View / Sort By / Refresh / New)
// and the per-icon menu (Open / Rename / Delete). Both are item arrays handed to the
// shared engine in context-menu.js; the actions live in desktop-icons.js.

import { openContextMenu, registerContextAction } from './context-menu.js';
import { closeStartMenu } from './start-menu.js';
import { isMobile } from '../utils.js';
import {
  setView, setSort, refreshDesktop, newTextDocument,
  openIcon, renameIcon, deleteIcon, getViewMode, getSortKey,
} from './desktop-icons.js';

// ── wallpaper menu ───────────────────────────────────
// null = divider; item with submenu = parent (no id); item with id = leaf.
// Built on every open so the bullets reflect the current view / sort.
function wallpaperMenu() {
  return [
    {
      label: 'View',
      submenu: [
        { id: 'view-icons', label: 'Icons', checked: getViewMode() === 'icons' },
        { id: 'view-list', label: 'List', checked: getViewMode() === 'list' },
        { id: 'view-details', label: 'Details', checked: getViewMode() === 'details' },
      ],
    },
    {
      label: 'Sort By',
      submenu: [
        { id: 'sort-name', label: 'Name', checked: getSortKey() === 'name' },
        { id: 'sort-type', label: 'Type', checked: getSortKey() === 'type' },
        { id: 'sort-modified', label: 'Modified', checked: getSortKey() === 'modified' },
      ],
    },
    null, // divider
    { id: 'refresh', label: 'Refresh' },
    null, // divider
    {
      label: 'New',
      submenu: [
        { id: 'new-text-document', label: 'Text Document' },
      ],
    },
  ];
}

// ── icon menu ────────────────────────────────────────
// The engine calls registered actions by id only, so the icon whose menu is
// open is remembered here.
let iconTargetId = null;

function iconMenu(itemId) {
  iconTargetId = Number(itemId);
  return [
    { id: 'icon-open', label: 'Open' },
    { id: 'icon-rename', label: 'Rename' },
    { id: 'icon-delete', label: 'Delete' },
  ];
}

function withTarget(fn) {
  return () => {
    if (iconTargetId === null) return;
    const id = iconTargetId;
    iconTargetId = null;
    fn(id);
  };
}

// ── register actions ─────────────────────────────────
registerContextAction('view-icons', () => setView('icons'));
registerContextAction('view-list', () => setView('list'));
registerContextAction('view-details', () => setView('details'));
registerContextAction('sort-name', () => setSort('name'));
registerContextAction('sort-type', () => setSort('type'));
registerContextAction('sort-modified', () => setSort('modified'));
registerContextAction('refresh', () => refreshDesktop());
registerContextAction('new-text-document', () => newTextDocument());
registerContextAction('icon-open', withTarget(id => openIcon(id)));
registerContextAction('icon-rename', withTarget(id => renameIcon(id)));
registerContextAction('icon-delete', withTarget(id => deleteIcon(id)));

// ── init ─────────────────────────────────────────────
export function initDesktopContextMenu() {
  const desktop = document.getElementById('desktop');
  if (!desktop) return;

  desktop.addEventListener('contextmenu', e => {
    if (isMobile()) return;
    e.preventDefault();
    closeStartMenu();
    const icon = e.target.closest('.desktop-icon');
    if (icon) {
      openContextMenu({ x: e.clientX, y: e.clientY, items: iconMenu(icon.dataset.iconId), target: 'icon' });
      return;
    }
    openContextMenu({ x: e.clientX, y: e.clientY, items: wallpaperMenu(), target: 'desktop' });
  });
}

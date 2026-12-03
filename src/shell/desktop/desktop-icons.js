// In-memory only by design: view, sort and created files reset on reload.

import { escapeHtml, cssUrl } from '../../shared/utils.js';
import { toggleOrFocusWindow } from '../window/window-manager.js';
import { isContextMenuOpen } from '../context-menu/context-menu.js';

const ICONS_HOST_ID = 'desktop-icons';
const DESKTOP_ID = 'desktop';
const TEXT_FILE_ICON = 'assets/icons/notepad.png';
const NEW_DOC_BASE = 'New Text Document';
const NEW_DOC_EXT = '.txt';
const FLASH_MS = 120; // matches the CSS repaint-flash animation

const EXT_TYPES = {
  txt: 'Text Document',
  pdf: 'PDF Document',
  exe: 'Application',
  com: 'Application',
};

// modifiedRank is the authored "Sort By Modified" order; created files sort after.
const DEFAULT_ITEMS = [
  { label: 'Terminal', icon: 'assets/icons/terminal.png', windowId: 'portfolio', aria: 'Open Terminal', modifiedRank: 1 },
  { label: 'About Me', icon: 'assets/icons/my-computer.png', windowId: 'hero', aria: 'Open About Me', modifiedRank: 2 },
  { label: 'Experience', icon: 'assets/icons/briefcase.png', windowId: 'experience', aria: 'Open Experience', modifiedRank: 3 },
  { label: 'Gradient Descent.exe', icon: 'assets/icons/slideshow.png', windowId: 'projects', aria: 'Open Gradient Descent project showcase', modifiedRank: 4 },
  { label: 'Contact', icon: 'assets/icons/email.png', windowId: 'contact', aria: 'Open Contact', modifiedRank: 5 },
  { label: 'Resume.pdf', icon: 'assets/icons/resume-pdf.png', windowId: 'resume', aria: 'Open Resume', modifiedRank: 6 },
];

const S = {
  items: [],
  view: 'icons', // 'icons' | 'list' | 'details'
  sortKey: null, // null (as authored) | 'name' | 'type' | 'modified'
  selectedId: null,
  nextId: 1,
  renameId: null,
};

let host = null;

function typeOfLabel(label) {
  const ext = /\.([a-z0-9]+)$/i.exec(String(label));
  if (!ext) return 'Application';
  return EXT_TYPES[ext[1].toLowerCase()] || 'File';
}

function makeItem(props) {
  return {
    id: S.nextId++,
    label: props.label,
    icon: props.icon,
    windowId: props.windowId || null,
    kind: props.kind || 'window',
    aria: props.aria || `Open ${props.label}`,
    kindLabel: typeOfLabel(props.label),
    modifiedRank: props.modifiedRank ?? 0,
    createdAt: props.createdAt ?? null,
  };
}

function findItem(id) {
  const key = Number(id);
  return S.items.find(item => item.id === key) || null;
}

function iconEl(id) {
  return host ? host.querySelector(`[data-icon-id="${Number(id)}"]`) : null;
}

export function getViewMode() {
  return S.view;
}

export function getSortKey() {
  return S.sortKey;
}

function byName(a, b) {
  return a.label.toLowerCase().localeCompare(b.label.toLowerCase()) || a.id - b.id;
}

function byModified(a, b) {
  if (a.createdAt === null && b.createdAt === null) return a.modifiedRank - b.modifiedRank || a.id - b.id;
  if (a.createdAt === null) return -1;
  if (b.createdAt === null) return 1;
  return a.createdAt - b.createdAt || a.id - b.id;
}

function sortedItems() {
  const items = [...S.items];
  if (S.sortKey === 'name') items.sort(byName);
  else if (S.sortKey === 'type') items.sort((a, b) => a.kindLabel.localeCompare(b.kindLabel) || byName(a, b));
  else if (S.sortKey === 'modified') items.sort(byModified);
  return items;
}

function iconHtml(item) {
  const selected = item.id === S.selectedId;
  const windowAttr = item.windowId ? ` data-window="${escapeHtml(item.windowId)}"` : '';
  return `<button type="button"${windowAttr} data-icon-id="${item.id}"`
    + ` class="desktop-icon${selected ? ' desktop-icon--selected' : ''}"`
    + ` role="option" aria-selected="${selected}" aria-label="${escapeHtml(item.aria)}">`
    + `<span class="desktop-icon__img" style="--icon-url: ${escapeHtml(cssUrl(item.icon))}" aria-hidden="true"></span>`
    + `<span class="desktop-icon__label">${escapeHtml(item.label)}</span>`
    + `<span class="desktop-icon__type">${escapeHtml(item.kindLabel)}</span>`
    + `</button>`;
}

export function renderDesktopIcons() {
  if (!host) return;
  host.dataset.view = S.view;
  host.innerHTML = sortedItems().map(iconHtml).join('');
}

export function setView(mode) {
  S.view = mode;
  renderDesktopIcons();
}

export function setSort(key) {
  S.sortKey = key;
  renderDesktopIcons();
}

export function refreshDesktop() {
  renderDesktopIcons();
  const desktop = document.getElementById(DESKTOP_ID);
  if (!desktop) return;
  desktop.querySelector('.desktop-repaint-flash')?.remove();
  const flash = document.createElement('div');
  flash.className = 'desktop-repaint-flash';
  flash.setAttribute('aria-hidden', 'true');
  desktop.appendChild(flash);
  setTimeout(() => flash.remove(), FLASH_MS + 30);
}

export function selectIcon(id) {
  const key = Number(id);
  if (!findItem(key)) return;
  S.selectedId = key;
  if (!host) return;
  host.querySelectorAll('.desktop-icon').forEach(el => {
    const on = Number(el.dataset.iconId) === key;
    el.classList.toggle('desktop-icon--selected', on);
    el.setAttribute('aria-selected', String(on));
  });
}

export function clearSelection() {
  if (S.selectedId === null) return;
  S.selectedId = null;
  if (host) host.querySelectorAll('.desktop-icon').forEach(el => {
    el.classList.remove('desktop-icon--selected');
    el.setAttribute('aria-selected', 'false');
  });
}

function openTextFile() {
  toggleOrFocusWindow('notepad');
  const textarea = document.getElementById('notepad-textarea');
  if (textarea) {
    textarea.value = '';
    textarea.focus();
  }
}

export function openIcon(id) {
  const item = findItem(id);
  if (!item) return;
  if (item.kind === 'file') openTextFile();
  else if (item.windowId) toggleOrFocusWindow(item.windowId);
}

export function renameIcon(id) {
  const item = findItem(id);
  const el = iconEl(id);
  if (!item || !el) return;
  const labelEl = el.querySelector('.desktop-icon__label');
  if (!labelEl || el.querySelector('.desktop-icon__rename')) return;

  S.renameId = item.id;
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'desktop-icon__rename';
  input.value = item.label;
  input.setAttribute('aria-label', 'Rename icon');
  labelEl.hidden = true;
  labelEl.insertAdjacentElement('afterend', input);
  input.focus();
  input.select();

  let done = false;
  // Like XP, Escape commits too; empty text keeps the old name.
  const finish = () => {
    if (done) return;
    done = true;
    S.renameId = null;
    const text = input.value.trim();
    input.remove();
    labelEl.hidden = false;
    if (text && text !== item.label) setLabel(item, text);
    else renderDesktopIcons();
    el.focus({ preventScroll: true });
  };
  input.addEventListener('blur', finish);
  input.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter' || e.key === 'Escape') finish();
  });
}

function setLabel(item, label) {
  item.label = label;
  item.kindLabel = typeOfLabel(label);
  item.aria = `Open ${label}`;
  renderDesktopIcons();
}

export function deleteIcon(id) {
  const key = Number(id);
  const index = S.items.findIndex(item => item.id === key);
  if (index < 0) return;
  S.items.splice(index, 1);
  if (S.selectedId === key) S.selectedId = null;
  renderDesktopIcons();
}

function uniqueLabel() {
  const base = NEW_DOC_BASE + NEW_DOC_EXT;
  const taken = new Set(S.items.map(item => item.label.toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  for (let n = 2; ; n++) {
    const candidate = `${NEW_DOC_BASE} (${n})${NEW_DOC_EXT}`;
    if (!taken.has(candidate.toLowerCase())) return candidate;
  }
}

export function newTextDocument() {
  const item = makeItem({
    label: uniqueLabel(),
    icon: TEXT_FILE_ICON,
    kind: 'file',
    modifiedRank: 0,
    createdAt: Date.now(),
  });
  S.items.push(item);
  renderDesktopIcons();
  selectIcon(item.id);
  renameIcon(item.id);
  return item;
}

function isTypingTarget() {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || el.isContentEditable === true;
}

function onDocumentKeyDown(e) {
  if (S.selectedId === null) return;
  if (isTypingTarget()) return;
  if (isContextMenuOpen()) return;
  if (e.key === 'F2') {
    e.preventDefault();
    renameIcon(S.selectedId);
  } else if (e.key === 'Delete') {
    e.preventDefault();
    deleteIcon(S.selectedId);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    openIcon(S.selectedId);
  }
}

export function initDesktopIcons() {
  host = document.getElementById(ICONS_HOST_ID);
  if (!host) return;
  if (!S.items.length) S.items = DEFAULT_ITEMS.map(makeItem);
  renderDesktopIcons();

  host.addEventListener('click', e => {
    if (e.target.closest('.desktop-icon__rename')) return;
    const btn = e.target.closest('.desktop-icon');
    if (!btn) return;
    selectIcon(btn.dataset.iconId);
  });

  host.addEventListener('dblclick', e => {
    const btn = e.target.closest('.desktop-icon');
    if (!btn) return;
    e.preventDefault();
    openIcon(btn.dataset.iconId);
  });

  const desktop = document.getElementById(DESKTOP_ID);
  desktop?.addEventListener('click', e => {
    if (!e.target.closest('.desktop-icon')) clearSelection();
  });

  document.addEventListener('keydown', onDocumentKeyDown);
}

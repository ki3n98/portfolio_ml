import { windowFrame } from '../../shell/window/frame.js';
import { menubarMenus } from '../../shared/menubar.js';

const MENUS = [
  { name: 'file', label: 'File', items: [
    { action: 'new', label: 'New' },
    { action: 'save', label: 'Save As&hellip;' },
    '-',
    { action: 'exit', label: 'Exit' },
  ] },
  { name: 'edit', label: 'Edit', items: [
    { action: 'undo', label: 'Undo' },
    '-',
    { action: 'cut', label: 'Cut' },
    { action: 'copy', label: 'Copy' },
    '-',
    { action: 'select-all', label: 'Select All' },
    { action: 'time-date', label: 'Time/Date' },
  ] },
  { name: 'format', label: 'Format', items: [{ action: 'word-wrap', label: 'Word Wrap', id: 'notepad-wordwrap-option' }] },
  { name: 'view', label: 'View', items: [{ action: 'status-bar', label: 'Status Bar', id: 'notepad-statusbar-option' }] },
  { name: 'help', label: 'Help', items: [{ action: 'about', label: 'About Notepad' }] },
];

export const notepadTemplate = windowFrame({
  id: 'notepad',
  title: 'Untitled - Notepad',
  icon: 'assets/icons/notepad.png',
  rect: { left: '34vw', top: '16vh', w: '560px', h: '520px' },
  body: `
      <div class="notepad__menubar" id="notepad-menubar">${menubarMenus('notepad', MENUS)}
      </div>
      <textarea class="notepad__textarea" id="notepad-textarea" spellcheck="false" aria-label="Notepad text area"></textarea>
      <div class="notepad__statusbar" id="notepad-statusbar" hidden>
        <span id="notepad-status-pos">Ln 1, Col 1</span>
      </div>
    `,
});

import { windowFrame } from '../../shell/window/frame.js';
import { iconStyle } from '../../shared/utils.js';

const MENU = ['File', 'Edit', 'View', 'Favorites', 'Tools', 'Help'];

// The sidebar must stay empty markup: CSS hides it with :empty.
const explorerWindow = ({ id, title, rect }) => windowFrame({
  id,
  title,
  icon: `assets/icons/${id}.png`,
  titleAttrs: ' data-explorer-title',
  rect,
  body: `
      <div class="explorer" data-explorer data-explorer-root="${id}">
        <div class="explorer__menubar">
          ${MENU.map(m => `<span class="explorer__menu-item">${m}</span>`).join('\n          ')}
        </div>
        <div class="explorer__address explorer__address-with-nav">
          <button type="button" class="explorer__nav-btn explorer__nav-btn--back" data-explorer-back aria-label="Back" style="${iconStyle('assets/icons/explorer-back.png')}">
            <span class="explorer__nav-btn-label">Back</span>
          </button>
          <button type="button" class="explorer__nav-btn" data-explorer-forward aria-label="Forward" style="${iconStyle('assets/icons/explorer-forward.png')}"></button>
          <span class="explorer__address-label">Address</span>
          <span class="explorer__address-icon" data-explorer-address-icon aria-hidden="true"></span>
          <span class="explorer__address-text" data-explorer-address-text>${title}</span>
        </div>
        <div class="explorer__body">
          <aside class="explorer__sidebar" data-explorer-sidebar></aside>
          <div class="explorer__content" data-explorer-content></div>
        </div>
        <div class="explorer__statusbar">
          <span data-explorer-status></span>
        </div>
      </div>
    `,
});

export const explorerTemplates = [
  { id: 'my-computer', title: 'My Computer', rect: { left: '24vw', top: '12vh', w: '640px', h: '460px' } },
  { id: 'my-documents', title: 'My Documents', rect: { left: '30vw', top: '16vh', w: '640px', h: '460px' } },
  { id: 'my-pictures', title: 'My Pictures', rect: { left: '36vw', top: '20vh', w: '640px', h: '460px' } },
].map(explorerWindow);

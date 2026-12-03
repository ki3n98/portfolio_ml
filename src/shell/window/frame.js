import { iconStyle } from '../../shared/utils.js';

const CONTROLS = `
      <div class="window__controls">
        <button type="button" class="window__btn window__btn--minimize" data-minimize aria-label="Minimize"></button>
        <button type="button" class="window__btn window__btn--maximize" data-maximize aria-label="Maximize"></button>
        <button type="button" class="window__btn window__btn--close" data-close aria-label="Close"></button>
      </div>`;

const FULLSCREEN_CONTROLS = `
      <div class="window__controls">
        <button type="button" class="window__btn window__btn--minimize" data-minimize aria-label="Minimize"></button>
        <button type="button" class="window__btn window__btn--maximize" disabled aria-label="Maximize (already fullscreen)"></button>
        <button type="button" class="window__btn window__btn--close" data-close aria-label="Close"></button>
      </div>`;

export function windowFrame({
  id, title, icon, body, rect,
  className = '', attrs = '', titleAttrs = '', bodyClass = '', bodyId = '',
  fullscreen = false,
}) {
  const style = rect
    ? ` style="--win-left: ${rect.left}; --win-top: ${rect.top}; --win-w: ${rect.w}; --win-h: ${rect.h};"`
    : '';
  const classes = ['window', fullscreen && 'window--fullscreen', className].filter(Boolean).join(' ');
  return `
  <section class="${classes}" id="window-${id}" data-window="${id}"${attrs}${style}>
    <header class="window__titlebar"${fullscreen ? '' : ' data-drag-handle'}>
      <span class="window__titlebar-icon" style="${iconStyle(icon)}" aria-hidden="true"></span><span class="window__title"${titleAttrs}>${title}</span>${fullscreen ? FULLSCREEN_CONTROLS : CONTROLS}
    </header>
    <div class="window__body${bodyClass ? ' ' + bodyClass : ''}"${bodyId ? ` id="${bodyId}"` : ''}>${body}</div>${fullscreen ? '' : `
    <div class="window__resize-handle" data-resize-handle aria-hidden="true"></div>`}
  </section>`;
}

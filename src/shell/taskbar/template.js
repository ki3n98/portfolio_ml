import { iconStyle } from '../../shared/utils.js';

const ICONS = 'assets/icons/';
const ARROW = `<span class="start-menu__item-arrow" style="${iconStyle(ICONS + 'submenu-arrow-green.svg')}" aria-hidden="true"></span>`;

const LEFT = [
  { window: 'portfolio', icon: 'terminal.png', label: 'Terminal', arrow: true },
  { window: 'hero', icon: 'my-computer.png', label: 'About Me', arrow: true },
  { window: 'experience', icon: 'briefcase.png', label: 'Experience', arrow: true },
  { window: 'projects', icon: 'slideshow.png', label: 'Gradient Descent.exe', arrow: true },
  { window: 'contact', icon: 'email.png', label: 'Contact', arrow: true },
  'divider',
  { window: 'paint', icon: 'paint.png', label: 'Paint' },
  { window: 'notepad', icon: 'notepad.png', label: 'Notepad' },
  { window: 'calculator', icon: 'calculator.png', label: 'Calculator' },
  'spacer',
  { icon: 'start-menu-programs.png', label: 'All Programs', arrow: true, className: 'start-menu__item--all' },
];

const RIGHT = [
  { window: 'my-documents', icon: 'my-documents.png', label: 'My Documents' },
  { window: 'my-pictures', icon: 'my-pictures.png', label: 'My Pictures' },
  { window: 'my-computer', icon: 'my-computer.png', label: 'My Computer' },
  'divider',
  { icon: 'control-panel.png', label: 'Control Panel' },
  { icon: 'search.png', label: 'Search' },
  { icon: 'help-support.png', label: 'Help and Support' },
  'divider',
  { action: 'logoff', icon: 'logoff.png', label: 'Log off', bordered: true },
  { action: 'shutdown', icon: 'turn-off.png', label: 'Turn Off Computer' },
];

const TRAY_LINKS = [
  { href: 'https://github.com/ki3n98', label: 'GitHub', icon: 'github.svg', external: true },
  { href: 'https://www.linkedin.com/in/kien-t-pham/', label: 'LinkedIn', icon: 'linkedin.svg', external: true },
  { href: 'assets/resume/Kien_Pham_resume.pdf', label: 'Download Resume', icon: 'resume.svg', download: true },
];

function menuItem(item, right) {
  if (item === 'divider') return '<li class="start-menu__divider" role="separator"></li>';
  if (item === 'spacer') return '<li class="start-menu__spacer" aria-hidden="true"></li>';
  const classes = ['start-menu__item', right && 'start-menu__item--right', item.className].filter(Boolean).join(' ');
  const target = item.window ? ` data-window="${item.window}"` : item.action ? ` data-action="${item.action}"` : ' disabled';
  const iconClass = 'start-menu__item-icon' + (item.bordered ? ' start-menu__item-icon--bordered' : '');
  const icon = `<span class="${iconClass}" style="${iconStyle(ICONS + item.icon)}" aria-hidden="true"></span>`;
  const label = right ? item.label : `<span class="start-menu__item-label">${item.label}</span>`;
  return `<li><button type="button" class="${classes}"${target}>${icon}${label}${item.arrow ? ARROW : ''}</button></li>`;
}

const trayLink = l => `
          <a href="${l.href}" class="nav__tray-icon"${l.external ? ' target="_blank" rel="noopener noreferrer"' : ''}${l.download ? ' download' : ''} aria-label="${l.label}">
            <span class="icon" style="${iconStyle(ICONS + l.icon)}" aria-hidden="true"></span>
          </a>`;

export const taskbarTemplate = `
  <nav class="nav" id="nav">
    <div class="nav__container">
      <button class="nav__logo" id="start-btn" aria-haspopup="true" aria-expanded="false">
        <span class="nav__logo-icon" style="${iconStyle(ICONS + 'windows-95.png')}" aria-hidden="true"></span>
        <span class="nav__logo-text">Kien</span>
      </button>
      <div class="nav__menu start-menu" id="nav-links">
        <header class="start-menu__header">
          <span class="start-menu__avatar" style="${iconStyle(ICONS + 'windows-95.png')}" aria-hidden="true"></span>
          <span class="start-menu__user">Kien</span>
        </header>
        <div class="start-menu__body">
          <ul class="start-menu__col start-menu__col--left">
            ${LEFT.map(i => menuItem(i, false)).join('\n            ')}
          </ul>
          <ul class="start-menu__col start-menu__col--right">
            ${RIGHT.map(i => menuItem(i, true)).join('\n            ')}
          </ul>
        </div>
      </div>
      <div class="nav__windows" id="nav-windows" aria-label="Open windows"></div>
      <div class="nav__tray" aria-label="Quick links and clock">
        <div class="nav__tray-icons">${TRAY_LINKS.map(trayLink).join('')}
        </div>
        <span class="nav__tray-clock" id="tray-clock"></span>
      </div>
    </div>
  </nav>`;

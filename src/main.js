import './mount.js';
import { initBootScreen } from './shell/boot-screen/index.js';
import { initLogonScreen } from './shell/logon-screen/index.js';
import { initStartMenu } from './shell/taskbar/start-menu.js';
import { initWindowManager } from './shell/window/window-manager.js';
import { initWindowDrag } from './shell/window/window-drag.js';
import { initDesktopIcons } from './shell/desktop/desktop-icons.js';
import { initDesktopContextMenu } from './shell/desktop/desktop-menus.js';
import { initWindowResize } from './shell/window/window-resize.js';
import { initTrayClock } from './shell/taskbar/tray-clock.js';
import { initContactForm } from './apps/contact/index.js';
import { initNotepad } from './apps/notepad/index.js';
import { initExplorer } from './apps/explorer/index.js';
import { initCalculator } from './apps/calculator/index.js';
import { initPaint } from './apps/paint/index.js';
import { initExperienceWindow } from './apps/experience/index.js';
import { initGradientDescent } from './apps/gradient-descent/index.js';
import { initTerminal } from './apps/terminal/index.js';

// Order matters: several features add document-level Escape/click listeners,
// and registration order decides which runs first.
initBootScreen();
initLogonScreen();
initStartMenu();
initWindowManager();
initWindowDrag();
initDesktopIcons();
initDesktopContextMenu();
initWindowResize();
initTrayClock();
initContactForm();
initNotepad();
initExplorer();
initCalculator();
initPaint();
initExperienceWindow();
initGradientDescent();
initTerminal();

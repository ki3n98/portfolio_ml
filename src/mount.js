// Must be main.js's first import: feature modules query the DOM when they are
// evaluated, so every template has to be in the page before they load.

import { logonScreenTemplate } from './shell/logon-screen/template.js';
import { taskbarTemplate } from './shell/taskbar/template.js';
import { desktopTemplate } from './shell/desktop/template.js';
import { terminalTemplate } from './apps/terminal/template.js';
import { aboutTemplate } from './apps/about/template.js';
import { experienceTemplate } from './apps/experience/template.js';
import { gradientDescentTemplate } from './apps/gradient-descent/template.js';
import { contactTemplate } from './apps/contact/template.js';
import { resumeTemplate } from './apps/resume/template.js';
import { notepadTemplate } from './apps/notepad/template.js';
import { paintTemplate } from './apps/paint/template.js';
import { calculatorTemplate } from './apps/calculator/template.js';
import { explorerTemplates } from './apps/explorer/template.js';

const windows = [
  terminalTemplate,
  aboutTemplate,
  experienceTemplate,
  gradientDescentTemplate,
  contactTemplate,
  resumeTemplate,
  notepadTemplate,
  paintTemplate,
  calculatorTemplate,
  ...explorerTemplates,
];

document.getElementById('boot-screen').insertAdjacentHTML('afterend', [
  logonScreenTemplate,
  taskbarTemplate,
  desktopTemplate,
  `<div class="windows" id="windows">${windows.join('')}\n  </div>`,
].join('\n'));

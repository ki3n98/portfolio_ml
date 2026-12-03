import { windowFrame } from '../../shell/window/frame.js';
import { menubarMenus } from '../../shared/menubar.js';
import { iconStyle } from '../../shared/utils.js';

const MENUS = [
  { name: 'file', label: 'File', items: [
    { action: 'new', label: 'New' },
    { action: 'save', label: 'Save As PNG&hellip;' },
    '-',
    { action: 'exit', label: 'Exit' },
  ] },
  { name: 'edit', label: 'Edit', items: [
    { action: 'undo', label: 'Undo' },
    { action: 'select-all', label: 'Select All' },
    '-',
    { action: 'clear-image', label: 'Clear Image' },
  ] },
  { name: 'view', label: 'View', items: [100, 150, 200, 300].map(z => ({ action: `zoom-${z}`, label: `${z}%` })) },
  { name: 'image', label: 'Image', items: [
    { action: 'flip-h', label: 'Flip Horizontal' },
    { action: 'flip-v', label: 'Flip Vertical' },
    { action: 'rotate', label: 'Rotate 90&deg;' },
    '-',
    { action: 'invert', label: 'Invert Colors' },
  ] },
  { name: 'colors', label: 'Colors', items: [{ action: 'edit-colors', label: 'Edit Colors&hellip;' }] },
  { name: 'help', label: 'Help', items: [{ action: 'about', label: 'About Paint' }] },
];

// [tool, icon file, label]
const TOOLS = [
  ['freeform', 'select', 'Free-Form Select'],
  ['select', 'select-rect', 'Select'],
  ['eraser', 'eraser', 'Eraser'],
  ['fill', 'fill', 'Fill With Color'],
  ['dropper', 'dropper', 'Pick Color'],
  ['zoom', 'zoom', 'Magnifier'],
  ['pencil', 'pencil', 'Pencil'],
  ['brush', 'brush', 'Brush'],
  ['airbrush', 'airbrush', 'Airbrush'],
  ['text', 'text', 'Text'],
  ['line', 'line', 'Line'],
  ['curve', 'curve', 'Curve'],
  ['rect', 'rect', 'Rectangle'],
  ['polygon', 'polygon', 'Polygon'],
  ['ellipse', 'ellipse', 'Ellipse'],
  ['rrect', 'rrect', 'Rounded Rectangle'],
];
const DEFAULT_TOOL = 'pencil';

const SWATCHES = [
  ['#000000', 'Black'], ['#808080', 'Gray'], ['#800000', 'Maroon'], ['#FF0000', 'Red'],
  ['#808000', 'Olive'], ['#FFFF00', 'Yellow'], ['#008000', 'Green'], ['#00FF00', 'Lime'],
  ['#008080', 'Teal'], ['#00FFFF', 'Cyan'], ['#FFFFFF', 'White'], ['#C0C0C0', 'Silver'],
  ['#000080', 'Navy'], ['#0000FF', 'Blue'], ['#800080', 'Purple'], ['#FF00FF', 'Magenta'],
  ['#A52A2A', 'Brown'], ['#D2B48C', 'Tan'], ['#FFA500', 'Orange'], ['#FFC0CB', 'Pink'],
];

const toolButton = ([tool, icon, label]) => {
  const active = tool === DEFAULT_TOOL;
  return `<button type="button" class="paint__tool${active ? ' paint__tool--active' : ''}" data-paint-tool="${tool}" style="${iconStyle(`assets/icons/paint-tools/${icon}.png`)}" aria-label="${label}" title="${label}"${active ? ' aria-pressed="true"' : ''}></button>`;
};

const swatchButton = ([color, label], i) =>
  `<button type="button" class="paint__swatch${i === 0 ? ' paint__swatch--active' : ''}" data-paint-color="${color}" style="--swatch-color:${color}" aria-label="${label}"></button>`;

export const paintTemplate = windowFrame({
  id: 'paint',
  title: 'untitled - Paint',
  icon: 'assets/icons/paint.png',
  rect: { left: '20vw', top: '10vh', w: '700px', h: '620px' },
  body: `
      <div class="paint" id="paint">
        <div class="paint__menubar" id="paint-menubar">${menubarMenus('paint', MENUS)}
          <input type="color" id="paint-color-picker" class="paint__color-picker" value="#000000" aria-hidden="true" tabindex="-1">
        </div>
        <div class="paint__workspace">
          <div class="paint__toolbox">
            ${TOOLS.map(toolButton).join('\n            ')}
          </div>
          <div class="paint__canvas-wrap">
            <canvas class="paint__canvas" id="paint-canvas"></canvas>
            <canvas class="paint__overlay" id="paint-overlay"></canvas>
          </div>
        </div>
        <div class="paint__palette-row">
          <div class="paint__current-color" aria-hidden="true">
            <span class="paint__current-color-bg"></span>
            <span class="paint__current-color-fg" id="paint-current-color"></span>
          </div>
          <div class="paint__palette">
            ${SWATCHES.map(swatchButton).join('\n            ')}
          </div>
          <button type="button" class="paint__clear" id="paint-clear">Clear</button>
        </div>
        <div class="paint__statusbar">
          <span class="paint__status-text">For Help, click Help Topics on the Help Menu.</span>
          <span class="paint__status-size" id="paint-canvas-size"></span>
        </div>
      </div>
    `,
});

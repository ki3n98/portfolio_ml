import { windowFrame } from '../../shell/window/frame.js';

const digit = (d, wide) => `<button type="button" class="calculator__btn${wide ? ' calculator__btn--wide' : ''}" data-calc-digit="${d}">${d}</button>`;
const op = o => `<button type="button" class="calculator__btn calculator__btn--op" data-calc-op="${o}">${o}</button>`;

// Grid order matters: = spans two rows and 0 spans two columns.
const KEYS = [
  '<button type="button" class="calculator__btn calculator__btn--clear" data-calc-clear>C</button>', op('÷'), op('×'), op('−'),
  digit(7), digit(8), digit(9), op('+'),
  digit(4), digit(5), digit(6), '<button type="button" class="calculator__btn calculator__btn--equals" data-calc-equals>=</button>',
  digit(1), digit(2), digit(3),
  digit(0, true), '<button type="button" class="calculator__btn" data-calc-decimal>.</button>',
];

export const calculatorTemplate = windowFrame({
  id: 'calculator',
  title: 'Calculator',
  icon: 'assets/icons/calculator.png',
  rect: { left: '60vw', top: '22vh', w: '320px', h: '460px' },
  body: `
      <div class="calculator" id="calculator">
        <div class="calculator__display" id="calculator-display" aria-live="polite">0</div>
        <div class="calculator__grid">
          ${KEYS.join('\n          ')}
        </div>
      </div>
    `,
});

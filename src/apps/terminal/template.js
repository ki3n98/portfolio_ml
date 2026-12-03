import { windowFrame } from '../../shell/window/frame.js';

export const terminalTemplate = windowFrame({
  id: 'portfolio',
  title: 'Terminal',
  icon: 'assets/icons/terminal.png',
  className: 'window--terminal window--maximized',
  attrs: ' data-default-open="true" data-ph="amber"',
  rect: { left: '6vw', top: '4vh', w: '1100px', h: '820px' },
  body: `
      <div class="term" id="term">
        <div class="term__crt" id="term-crt">
          <span class="term__beam" aria-hidden="true"></span>
          <div class="term__masthead">
            <nav class="term__keybar" aria-label="Function keys">
              <button type="button" data-key="help"><b>F1</b> Help</button>
              <button type="button" data-key="resume"><b>F2</b> Resume</button>
              <button type="button" data-key="proj"><b>F3</b> Projects</button>
              <button type="button" data-key="contact"><b>F4</b> Contact</button>
              <button type="button" data-key="clear"><b>F5</b> Clear</button>
              <button type="button" data-key="color"><b>F6</b> Color</button>
              <span class="fill"></span>
              <span class="hint">type <b>help</b> ⏎</span>
            </nav>
          </div>
          <main class="term__screen" id="term-screen" aria-live="polite"></main>
          <div class="term__promptbar">
            <span class="ps1" id="term-ps1">Terminal&gt;</span>
            <input id="term-cmd" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Command" />
            <span class="term__caret" aria-hidden="true"></span>
          </div>
        </div>
        <footer class="term__status">
          <span class="cell" id="term-counts">loading…</span>
          <span class="cell sizectl" role="group" aria-label="Terminal font size"><button type="button" id="term-size-down" title="Decrease font size">[-]</button><b id="term-sizeval">14px</b><button type="button" id="term-size-up" title="Increase font size">[+]</button></span>
          <span class="spacer"></span>
          <span class="rot" id="term-rot"></span>
          <span class="spacer"></span>
        </footer>
      </div>
    `,
});

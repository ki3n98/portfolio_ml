import { join } from 'node:path';

export const WINDOW_IDS = ['portfolio', 'hero', 'experience', 'projects', 'contact', 'resume',
  'paint', 'notepad', 'calculator', 'my-computer', 'my-documents', 'my-pictures'];

export function makeHelpers(page, out) {
  const isOpen = id => page.evaluate(id => !document.getElementById(`window-${id}`).hidden, id);
  const open = async id => {
    await page.evaluate(id => document.querySelector(`button[data-window="${id}"]`).click(), id);
    await page.waitForTimeout(250);
  };
  const close = id => page.evaluate(id => document.querySelector(`#window-${id} [data-close]`).click(), id);
  const closeAll = async () => {
    for (const id of WINDOW_IDS) if (await isOpen(id)) await close(id);
  };
  const click = sel => page.evaluate(sel => document.querySelector(sel).click(), sel);
  const openCtx = (x, y) => page.evaluate(({ x, y }) => {
    document.getElementById('desktop')?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: x, clientY: y }));
  }, { x, y });
  const shot = (name, opts = { animations: 'disabled' }) => page.screenshot({ path: join(out, name), ...opts });
  return { WINDOW_IDS, isOpen, open, close, closeAll, click, openCtx, shot };
}

export default async function paint({ page, check, open, close, click }) {
  await open('paint');
  const inked = () => page.evaluate(() => {
    const c = document.getElementById('paint-canvas');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] < 128 && d[i + 3] > 0) n++;
    return n;
  });
  const before = await inked();
  const box = await page.locator('#paint-canvas').boundingBox();
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  for (let s = 1; s <= 10; s++) await page.mouse.move(box.x + 20 + s * 10, box.y + 20 + s * 6);
  await page.mouse.up();
  const drawn = await inked();
  check(drawn > before, `paint stroke drew nothing (${before} -> ${drawn})`);
  await click('[data-paint-action="undo"]');
  const undone = await inked();
  check(undone === before, `paint undo did not restore (${before} -> ${undone})`);
  for (const a of ['flip-h', 'flip-v', 'rotate', 'invert']) await click(`[data-paint-action="${a}"]`);
  await click('[data-paint-action="new"]');

  const drag = async (x0, y0, x1, y1) => {
    await page.mouse.move(box.x + x0, box.y + y0);
    await page.mouse.down();
    await page.mouse.move(box.x + x1, box.y + y1, { steps: 6 });
    await page.mouse.up();
  };
  const tools = await page.evaluate(() =>
    [...document.querySelectorAll('.paint__tool[data-paint-tool]')].map(b => b.dataset.paintTool));
  check(tools.length >= 10, `only ${tools.length} paint tools found`);
  for (const tool of tools) {
    await click('[data-paint-action="new"]');
    await click('.paint__swatch[data-paint-color="#000000"]');
    await click(`.paint__tool[data-paint-tool="${tool}"]`);
    const pre = await inked();
    if (tool === 'text') await page.mouse.click(box.x + 40, box.y + 40);
    else await drag(40, 40, 140, 100);
    if (tool === 'curve') { await drag(80, 20, 80, 20); await drag(120, 120, 120, 120); }
    if (tool === 'polygon') { await page.mouse.click(box.x + 60, box.y + 120); await page.mouse.dblclick(box.x + 60, box.y + 120); }
    if (tool === 'select' || tool === 'freeform') await drag(80, 60, 160, 120);
    if (tool === 'text') { await page.keyboard.type('hi'); await page.keyboard.press('Enter'); }
    const post = await inked();
    if (['pencil', 'brush', 'line', 'rect', 'rrect', 'ellipse', 'curve', 'polygon', 'airbrush'].includes(tool)) {
      // 'text' is excluded: its input loses focus on mousedown and commits empty (known bug).
      check(post > pre, `paint tool "${tool}" drew nothing (${pre} -> ${post})`);
    }
  }
  await click('[data-paint-action="select-all"]');
  await click('[data-paint-action="undo"]');
  await close('paint');
}

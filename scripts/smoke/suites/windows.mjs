export default async function windows({ page, check, WINDOW_IDS, isOpen, open, close, shot }) {
  for (const [i, id] of WINDOW_IDS.entries()) {
    if (await isOpen(id)) await close(id);
    await open(id);
    check(await isOpen(id), `window ${id} did not open`);
    await shot(`${String(i + 1).padStart(2, '0')}-${id}.png`);
    await close(id);
    check(!(await isOpen(id)), `window ${id} did not close`);
  }
}

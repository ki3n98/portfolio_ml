export default async function calculator({ page, check, open, close, click }) {
  await open('calculator');
  for (const sel of ['[data-calc-digit="2"]', '[data-calc-op="+"]', '[data-calc-digit="3"]', '[data-calc-equals]']) await click(sel);
  const calc = await page.textContent('#calculator-display');
  check(calc.trim() === '5', `calculator 2+3 shows "${calc}"`);
  await close('calculator');
}

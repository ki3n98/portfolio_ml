export function desktopHelpers({ page, open, close, openCtx }) {
  const DEFAULT_LABELS = ['Terminal', 'About Me', 'Experience',
    'Gradient Descent.exe', 'Contact', 'Resume.pdf'];
  const DEFAULT_WINDOWS = ['portfolio', 'hero', 'experience', 'projects', 'contact', 'resume'];
  const js = (fn, arg) => page.evaluate(fn, arg);
  const iconLabels = () => js(() => [...document.querySelectorAll('.desktop-icon')]
    .map(el => el.querySelector('.desktop-icon__label').textContent));
  const iconCount = () => js(() => document.querySelectorAll('.desktop-icon').length);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const json = v => JSON.stringify(v);
  const menuLabels = () => js(() => [...document.querySelectorAll('#context-menu > .context-menu__item')]
    .map(el => el.textContent.replace('\u25B6', '').trim()));
  const submenuData = parent => js(p => {
    const btn = [...document.querySelectorAll('#context-menu .context-menu__item--parent')]
      .find(b => b.dataset.parentFor === p);
    return btn ? JSON.parse(btn.dataset.submenu) : null;
  }, parent);
  const submenuLabels = async parent => (await submenuData(parent) || []).map(i => i.label);
  const activeSubLabel = async parent => {
    const data = await submenuData(parent);
    return data ? (data.find(i => i.checked) || {}).label || null : null;
  };
  const openSubmenu = async parent => {
    await js(p => [...document.querySelectorAll('#context-menu .context-menu__item--parent')]
      .find(b => b.dataset.parentFor === p)
      .dispatchEvent(new MouseEvent('mouseenter', { bubbles: true })), parent);
    await page.waitForTimeout(220);
  };
  const openWallpaperMenu = async () => { await openCtx(700, 500); await page.waitForTimeout(120); };
  const subLeaf = id => `#context-submenu [data-menu-id="${id}"]`;
  const viewMode = () => js(() => document.getElementById('desktop-icons').dataset.view);
  const hotLabel = () => js(() => {
    const hot = document.querySelector('#context-menu .context-menu__item--hot');
    return hot ? hot.textContent.replace(/[\u25B6\u25CF]/g, '').trim() : null;
  });
  const hotSubLabel = () => js(() => {
    const hot = document.querySelector('#context-submenu .context-menu__item--hot');
    return hot ? hot.textContent.replace(/[\u25B6\u25CF]/g, '').trim() : null;
  });
  const selectedCount = () => js(() => document.querySelectorAll('.desktop-icon--selected').length);
  const selectIcon = label => js(l => {
    const el = [...document.querySelectorAll('.desktop-icon')]
      .find(e => e.querySelector('.desktop-icon__label').textContent === l);
    if (el) el.click();
    return !!el;
  }, label);
  const dblClickIcon = label => js(l => {
    const el = [...document.querySelectorAll('.desktop-icon')]
      .find(e => e.querySelector('.desktop-icon__label').textContent === l);
    if (el) el.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    return !!el;
  }, label);
  const docsItemCount = async () => {
    await open('my-documents');
    await page.waitForTimeout(250);
    const n = await js(() => document.querySelectorAll('#window-my-documents .explorer__item').length);
    await close('my-documents');
    return n;
  };
  return {
    DEFAULT_LABELS, DEFAULT_WINDOWS, js, iconLabels, iconCount, same, json, menuLabels, submenuLabels,
    activeSubLabel, openSubmenu, openWallpaperMenu, subLeaf, viewMode, hotLabel, hotSubLabel, selectedCount,
    selectIcon, dblClickIcon, docsItemCount,
  };
}

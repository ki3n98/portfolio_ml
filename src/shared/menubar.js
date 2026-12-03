// Spec: [{ name, label, items: [{ action, label, id? } | '-'] }]. '-' is a divider.
export function menubarMenus(prefix, menus) {
  return menus.map(({ name, label, items }) => `
  <div class="${prefix}__menu">
    <button type="button" class="${prefix}__menu-item" data-${prefix}-menu="${name}" aria-haspopup="true" aria-expanded="false">${label}</button>
    <div class="${prefix}__menu-dropdown" data-${prefix}-dropdown="${name}">${items.map(item => item === '-'
      ? `\n      <div class="${prefix}__menu-divider"></div>`
      : `\n      <button type="button" class="${prefix}__menu-option" data-${prefix}-action="${item.action}"${item.id ? ` id="${item.id}"` : ''}>${item.label}</button>`).join('')}
    </div>
  </div>`).join('');
}

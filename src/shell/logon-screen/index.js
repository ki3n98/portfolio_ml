let logonScreen = null;
let userTile = null;

export function initLogonScreen() {
  if (logonScreen) return;
  logonScreen = document.getElementById('logon-screen');
  if (!logonScreen) return;

  userTile = logonScreen.querySelector('.logon-screen__user-tile');
  const shutDown = logonScreen.querySelector('.logon-screen__shut-down');
  userTile?.addEventListener('click', () => location.reload());
  shutDown?.addEventListener('click', () => location.reload());
}

export function showLogonScreen() {
  if (!logonScreen) return;
  logonScreen.removeAttribute('hidden');
  userTile?.focus();
}

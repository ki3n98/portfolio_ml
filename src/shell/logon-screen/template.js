export const logonScreenTemplate = `
  <div class="logon-screen" id="logon-screen" hidden>
    <div class="logon-screen__top"></div>
    <div class="logon-screen__middle">
      <div class="logon-screen__left">
        <div class="logon-screen__logo">
          <img class="logon-screen__flag" src="assets/icons/windows-95.png" alt="" aria-hidden="true">
          <div class="logon-screen__wordmark">
            <span class="logon-screen__wordmark-ms">Microsoft<sup>&reg;</sup></span>
            <span class="logon-screen__wordmark-main">Windows<span class="logon-screen__wordmark-xp">xp</span></span>
          </div>
        </div>
        <p class="logon-screen__hint">To begin, click your user name</p>
      </div>
      <div class="logon-screen__divider" aria-hidden="true"></div>
      <div class="logon-screen__right">
        <button class="logon-screen__user-tile" type="button" aria-label="Log on as Guest">
          <img class="logon-screen__avatar" src="assets/img/emi.jpg" alt="">
          <span class="logon-screen__username">Guest</span>
        </button>
      </div>
    </div>
    <div class="logon-screen__bottom">
      <button class="logon-screen__shut-down" type="button">
        <span class="logon-screen__shut-down-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M12 3v8" /><path d="M7.05 6.05a7 7 0 1 0 9.9 0" /></svg>
        </span>
        <span>Turn off computer</span>
      </button>
      <p class="logon-screen__note">After you log on, you can add or change accounts.<br>Just go to Control Panel and click User Accounts.</p>
    </div>
  </div>`;

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const isMobile = () => window.matchMedia('(max-width: 768px)').matches;

// --icon-url is read by stylesheets at different folder depths, so a relative
// url() would resolve differently per file. Always hand it an absolute URL.
export const cssUrl = path => `url('${new URL(path, document.baseURI).href}')`;

export const iconStyle = path => `--icon-url: ${cssUrl(path)}`;

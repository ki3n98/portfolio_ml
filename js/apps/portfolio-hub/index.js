// Portfolio Hub ("C:\Kien_Pham" Explorer window): the recruiter-facing landing
// view. Re-implemented as a working DOS-style terminal — see terminal.js.

import { initPortfolioHub as initTerminal } from './terminal.js';

export function initPortfolioHub() {
  return initTerminal();
}

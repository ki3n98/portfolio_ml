import { PORTFOLIO_PROJECTS } from '../../data/projects.js';
import { PORTFOLIO_EXPERIENCE } from '../../data/experience.js';
import { SKILL_GROUPS } from '../../data/skills.js';

export const RESUME_PDF = 'assets/resume/Kien_Pham_resume.pdf';
export const GITHUB = 'https://github.com/ki3n98';
export const LINKEDIN = 'https://www.linkedin.com/in/kien-t-pham/';

export const ROOT_PATH = 'Terminal';
export const DIRS = ['projects', 'experience', 'skills'];
export const PHOSPHORS = ['amber', 'green', 'white'];
export const SIZE_MIN = 12;
export const SIZE_MAX = 20;

export const projects = PORTFOLIO_PROJECTS.filter(p => p.includeInOverview !== false);
export const experience = PORTFOLIO_EXPERIENCE;
export const skillGroups = SKILL_GROUPS;

export const isWin = p => /best|award/i.test(p.award || '');
export const awardCount = projects.filter(isWin).length + 1;
export const skillCount = skillGroups.reduce((n, g) => n + g.skills.length, 0);

// Session-only: the site never writes to storage.
export const S = { hist: [], hi: -1, bannerFont: 'ANSI Shadow', detailFont: 'ANSI Shadow', cwd: '', fontSize: 14 };

export const cwdPath = () => ROOT_PATH + (S.cwd ? '\\' + S.cwd[0].toUpperCase() + S.cwd.slice(1) : '');
export const ps1 = () => cwdPath() + '>';

export function resolveProject(arg) {
  if (!arg) return -1;
  const n = Number(arg) - 1;
  if (!Number.isNaN(n) && projects[n]) return n;
  const q = arg.toLowerCase().replace(/[\\/:*?"<>|]/g, '').trim();
  return projects.findIndex(p => p.title.toLowerCase().startsWith(q));
}

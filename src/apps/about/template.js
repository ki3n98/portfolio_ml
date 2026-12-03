import { windowFrame } from '../../shell/window/frame.js';
import { iconStyle } from '../../shared/utils.js';

const SKILLS = [
  ['pytorch', 'PyTorch'], ['tensorflow', 'TensorFlow'], ['python', 'Python'],
  ['computer-vision', 'Computer Vision'], ['nlp', 'NLP'], ['deep-learning', 'Deep Learning'],
  ['langchain', 'LangChain'], ['fastapi', 'FastAPI'], ['rest-api', 'REST API'],
  ['postgresql', 'PostgreSQL', 'skill__icon--postgres'], ['docker', 'Docker'], ['nextjs', 'Next.js'],
  ['html', 'HTML'], ['css', 'CSS'], ['javascript', 'JavaScript'], ['aws', 'AWS'],
];

const skillChip = ([icon, label, extra]) =>
  `<span class="skill"><span class="skill__icon${extra ? ' ' + extra : ''}" style="${iconStyle(`assets/icons/${icon}.svg`)}"></span>${label}</span>`;

export const aboutTemplate = windowFrame({
  id: 'hero',
  title: 'About Me',
  icon: 'assets/icons/my-computer.png',
  rect: { left: 'calc(50vw - 390px)', top: 'calc(50vh - 400px)', w: '780px', h: '800px' },
  body: `
      <div class="hero" id="hero">
        <div class="hero__container">
          <h1 class="hero__title fade-in">Kien Pham</h1>
          <p class="hero__role fade-in">Data Scientist · Southern California</p>
          <p class="hero__subtitle fade-in">
            I'm a data scientist who works on <b>machine learning</b>, mostly NLP and computer vision. I'm finishing my B.S. in Computer Science at CSU Long Beach and I've been admitted to the online M.S. program at Georgia Tech. I'm looking for a full-time role where I can use data to solve real problems.
          </p>
          <div class="hero__skills fade-in">
            ${SKILLS.map(skillChip).join('\n            ')}
          </div>
          <p class="hero__education fade-in">B.S. Computer Science, CSU Long Beach (Dec 2026) · M.S. Computer Science (admitted), Georgia Tech</p>
          <button type="button" class="hero__cta fade-in" data-open-window="portfolio">
            View My Work <span class="arrow">&rarr;</span>
          </button>
        </div>
      </div>
    `,
});

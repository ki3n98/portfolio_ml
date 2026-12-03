import { windowFrame } from '../../shell/window/frame.js';

export const experienceTemplate = windowFrame({
  id: 'experience',
  title: 'Experience',
  icon: 'assets/icons/briefcase.png',
  rect: { left: '26vw', top: '6vh', w: '760px', h: '820px' },
  body: `
      <div class="experience" id="experience">
        <div class="experience__container">
          <div id="experience-list"></div>
          <button type="button" class="hero__cta fade-in experience__contact-cta" data-open-window="contact">
            Get in Touch <span class="arrow">&rarr;</span>
          </button>
        </div>
      </div>
    `,
});

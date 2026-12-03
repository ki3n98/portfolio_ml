import { windowFrame } from '../../shell/window/frame.js';
import { PORTFOLIO_PROJECTS } from '../../data/projects.js';

const steps = PORTFOLIO_PROJECTS.map((_, i) => `<div class="gd-step" data-index="${i}"></div>`).join('\n          ');

export const gradientDescentTemplate = windowFrame({
  id: 'projects',
  title: 'Projects',
  icon: 'assets/icons/slideshow.png',
  fullscreen: true,
  bodyClass: 'window__body--scroll',
  bodyId: 'window-projects-body',
  body: `
      <div class="projects" id="projects">
        <div class="gd-sticky">
          <canvas id="gd-canvas" aria-hidden="true"></canvas>
          <div class="gd-intro">
            <span class="gd-intro__eyebrow">Gradient Descent</span>
            <h2 class="gd-intro__title">Projects Through the Lens of Gradient Descent</h2>
            <div class="gd-intro__text-wrap">
              <p class="gd-intro__text gd-intro__text--expanded">Each project is one step down the loss curve, and each one is built a little better than the last.</p>
              <p class="gd-intro__text gd-intro__text--compact">Each project is one step down the loss curve.</p>
            </div>
          </div>
          <span class="gd-label gd-label--y">Loss</span>
          <span class="gd-label gd-label--x">Iteration</span>

          <div class="gd-info" id="gd-info">
            <div class="gd-info__header">
              <span class="gd-info__step" id="gd-info-step"></span>
              <span class="gd-info__gradient" id="gd-info-gradient"></span>
            </div>
            <div class="gd-info__media" id="gd-info-media" aria-hidden="true">
              <video class="gd-info__media-video" id="gd-info-media-video" muted loop playsinline preload="metadata"></video>
              <img class="gd-info__media-img" id="gd-info-media-img" alt="" />
              <iframe class="gd-info__media-embed" id="gd-info-media-embed" title="" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
              <div class="gd-info__media-type" id="gd-info-media-type"></div>
              <div class="gd-info__media-text" id="gd-info-media-text"></div>
            </div>
            <h3 class="gd-info__title" id="gd-info-title"></h3>
            <p class="gd-info__award" id="gd-info-award"></p>
            <p class="gd-info__desc" id="gd-info-desc"></p>
            <div class="gd-info__tags" id="gd-info-tags"></div>
            <div class="gd-info__actions">
              <a href="#" class="gd-info__link" id="gd-info-link">View Project &rarr;</a>
              <a href="#" class="gd-info__link gd-info__link--secondary" id="gd-info-secondary-link" hidden>Download Resume</a>
              <a href="#" class="gd-info__link gd-info__link--secondary" id="gd-info-tertiary-link" hidden>Devpost</a>
            </div>
          </div>

          <div class="gd-overview-cta" id="gd-overview-cta" aria-hidden="true">
            <button type="button" class="gd-overview-cta__btn" data-open-window="experience" data-close-window="projects">
              View Experience <span class="arrow">&rarr;</span>
            </button>
            <button type="button" class="gd-overview-cta__btn" data-open-window="contact" data-close-window="projects">
              Get in Touch <span class="arrow">&rarr;</span>
            </button>
          </div>

          <div class="gd-scroll-hint" id="gd-scroll-hint">
            <span class="gd-scroll-hint__text">Scroll to follow the descent</span>
            <span class="gd-scroll-hint__arrow" aria-hidden="true"></span>
          </div>
        </div>

        <div class="gd-steps">
          <div class="gd-step" data-phase="intro"></div>
          ${steps}
        </div>
      </div>
    `,
});

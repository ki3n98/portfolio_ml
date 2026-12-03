import { windowFrame } from '../../shell/window/frame.js';
import { iconStyle } from '../../shared/utils.js';

// botcheck is the Web3Forms honeypot and must stay hidden and unchecked.
export const contactTemplate = windowFrame({
  id: 'contact',
  title: 'Contact',
  icon: 'assets/icons/email.png',
  rect: { left: '48vw', top: '10vh', w: '520px', h: '720px' },
  body: `
      <div class="contact" id="contact">
        <div class="contact__container">
          <p class="contact__text fade-in">
            If you'd like to work together, or just talk, send me an email.
          </p>
          <a href="mailto:kienp98@gmail.com" class="contact__email fade-in">kienp98@gmail.com</a>
          <div class="contact__socials fade-in">
            <a href="https://github.com/ki3n98" class="social-link" target="_blank" rel="noopener noreferrer">
              <span class="icon icon--social" style="${iconStyle('assets/icons/github.svg')}" aria-hidden="true"></span>
              GitHub
            </a>
            <a href="https://www.linkedin.com/in/kien-t-pham/" class="social-link" target="_blank" rel="noopener noreferrer">
              <span class="icon icon--social" style="${iconStyle('assets/icons/linkedin.svg')}" aria-hidden="true"></span>
              LinkedIn
            </a>
          </div>
          <a href="assets/resume/Kien_Pham_resume.pdf" class="contact__resume fade-in" download>Download Resume</a>

          <hr class="contact-form__divider fade-in">

          <h2 class="contact-form__heading fade-in">Send Me a Message</h2>
          <p class="contact-form__intro fade-in">
            You can also use the form below. It goes straight to my inbox.
          </p>

          <form class="contact-form fade-in" id="contact-form">
            <input type="hidden" name="access_key" value="eeffad8c-fa4e-431b-b8c0-9af41d5ad8b2">
            <input type="checkbox" name="botcheck" class="contact-form__botcheck" tabindex="-1" autocomplete="off">

            <div class="contact-form__row">
              <label class="contact-form__label" for="contact-name">Name</label>
              <input class="contact-form__input" type="text" id="contact-name" name="name" required autocomplete="name">
            </div>
            <div class="contact-form__row">
              <label class="contact-form__label" for="contact-email">Email</label>
              <input class="contact-form__input" type="email" id="contact-email" name="email" required autocomplete="email">
            </div>
            <div class="contact-form__row">
              <label class="contact-form__label" for="contact-subject">Subject</label>
              <input class="contact-form__input" type="text" id="contact-subject" name="subject" autocomplete="off">
            </div>
            <div class="contact-form__row">
              <label class="contact-form__label" for="contact-message">Message</label>
              <textarea class="contact-form__input contact-form__input--textarea" id="contact-message" name="message" rows="5" required></textarea>
            </div>

            <button type="submit" class="contact-form__submit">Send Message</button>
            <p class="contact-form__status" id="contact-form-status" role="status" aria-live="polite"></p>
          </form>
        </div>
      </div>
    `,
});

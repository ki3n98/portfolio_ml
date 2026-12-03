import { windowFrame } from '../../shell/window/frame.js';

export const resumeTemplate = windowFrame({
  id: 'resume',
  title: 'Kien_Pham_resume.pdf - Adobe Reader',
  icon: 'assets/icons/resume-pdf.png',
  rect: { left: '8vw', top: '6vh', w: '1000px', h: '780px' },
  body: `
      <iframe class="resume-viewer__frame" src="assets/resume/Kien_Pham_resume.pdf" title="Kien Pham Resume"></iframe>
    `,
});

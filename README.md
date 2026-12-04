# Kien Pham - Portfolio Website

A **static portfolio website** built with plain HTML, CSS, and JavaScript (no frameworks). It simulates a Windows XP desktop environment featuring functional "apps" and an interactive Gradient Descent visualization.

Built by **Kien Pham** - Computer Science student at CSU Long Beach, Data Science Intern at TRSS, showcasing ML/software engineering experience.

## Preview

![Portfolio Preview](assets/screenshots/portfolio-preview.png)

## Features

### Desktop Environment Simulation
- Windows XP-inspired interface with taskbar, start menu, and desktop icons
- Functional window management: drag, resize, maximize, minimize, close, focus

### Desktop Applications
- **Notepad** - Text editor with save/load functionality to virtual filesystem
- **Paint** - Drawing application with pencil, brush, eraser, colors, filters, undo/redo
- **Calculator** - Full-featured calculator with arithmetic operations
- **File Explorer** - Navigate My Computer, Documents, and Pictures folders

### Portfolio Sections
- **About Me** - Personal introduction, education, and skills showcase
- **Experience** - Work history and internships (TRSS, CSULB Research)
- **Gradient Descent Visualization** - Interactive scroll-based project showcase
- **Contact** - Email contact form and social media links

### Gradient Descent Project Showcase
- Scroll-driven visualization showing projects as optimization steps
- Animated loss curve with project milestones
- Video/image embeds for each project
- Responsive project cards with tags and links

## Quick Start

```bash
cd /home/kieen/portfolio_ml
npm install    # Install Node dependencies (first time only)
npm run dev    # Start static server on http://localhost:8000 (prints the site and mockups links)
```

The server auto-reloads when you save changes to `index.html`, `src/`, or `assets/`.

**No Node.js?** Use Python's built-in server:
```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## File Structure

Feature folders: each feature keeps its JS, CSS and window markup together.

```
portfolio_ml/
├── index.html              # Shell: stylesheet links, import map, boot screen, src/main.js
├── src/
│   ├── main.js             # Imports mount.js, then calls every feature's init()
│   ├── mount.js            # Inserts all window templates before features load
│   ├── shell/              # Desktop chrome
│   │   ├── boot-screen/    logon-screen/   taskbar/
│   │   ├── window/         # Window manager, drag, resize, windowFrame()
│   │   ├── desktop/        # Desktop icons + right-click menus
│   │   └── context-menu/   # Shared context-menu engine
│   ├── apps/               # One folder per window
│   │   ├── about/  experience/  contact/  resume/
│   │   ├── notepad/  calculator/  explorer/  paint/
│   │   ├── gradient-descent/
│   │   └── terminal/
│   ├── shared/             # utils.js, menubar.js, ascii.js
│   ├── data/               # Projects, project details, experience, skills
│   └── styles/             # base.css, responsive.css, win95/ theme layer
├── assets/                 # Icons, images, videos, resume PDFs
├── scripts/
│   ├── smoke/              # Playwright smoke test: runner, helpers, suites/
│   └── compare-shots.mjs   # Screenshot pixel diff
├── mockups/                # Design prototypes
└── package.json
```

A feature folder typically holds `index.js` (exports `initX()`), `template.js` (window markup) and `<feature>.css`. The full feature → folder map and code conventions are in `AGENTS.md`.

## Desktop Apps Details

### Notepad
- **File Menu**: New, Save As, Exit
- **Edit Menu**: Undo, Cut, Copy, Select All, Time/Date
- **Format Menu**: Word Wrap
- **View Menu**: Status Bar toggle
- Save files to virtual filesystem (localStorage)

### Paint
- **Tools**: Pencil, Brush, Eraser, Fill, Dropper, Line, Curve, Rectangle, Polygon, Ellipse
- **Image Menu**: Flip Horizontal/Vertical, Rotate 90°, Invert Colors
- **Colors**: 20 predefined colors with custom color picker
- **Actions**: Undo/Redo, Clear Image, Save as PNG
- **Zoom**: 100%, 150%, 200%, 300%

### Calculator
- Basic arithmetic: addition, subtraction, multiplication, division
- Clear functionality
- Decimal support
- Keyboard-friendly

### File Explorer
- Navigate My Computer, Documents, Pictures
- Browser-style navigation (Back, Forward, Up)
- File listing with icons

## Gradient Descent Visualization

The portfolio uses an innovative scroll-based visualization where each project represents a step down the gradient descent curve:

1. **Scroll to follow the optimization path** - Projects appear in order of "optimization progress"
2. **Interactive timeline** - Hover/click to see detailed project information
3. **Rich media** - Videos, images, and project thumbnails
4. **Responsive design** - Works on desktop and mobile

## Technologies Used

- **HTML5** - Semantic markup
- **CSS3** - Custom properties, flexbox, grid, animations
- **Vanilla JavaScript** - No frameworks, pure DOM manipulation
- **Canvas API** - Paint app and gradient descent visualization
- **Web3Forms** - Contact form backend

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)

## Development

### Running Tests

```bash
npm run smoke   # headless Chromium smoke test of every window and app
```

**Smoke tests** open every window and drive apps (Paint, Notepad, Calculator, Explorer, Gradient Descent, Terminal), failing on any console error.

**Visual regression testing** compares screenshots against a baseline:
1. Before making changes: `SMOKE_OUT=baseline npm run smoke`
2. After making changes: `npm run smoke`
3. Compare results: `node scripts/compare-shots.mjs`

The tray clock and gradient descent canvas animation differ between runs; anything else is a real visual change. Screenshots go to `scripts/.smoke-out/latest`.

**Note:** If Chromium fails with `libnspr4.so` / `libnss3.so` missing, run `sudo npx playwright install-deps chromium` once.

### Project Structure

#### Source (`src/`)
Feature folders, each exporting an `initX()` from `index.js`. See the file structure above and `AGENTS.md` for conventions (files ≤400 lines, templates stay pure, no circular imports, etc.).

#### Events
- Window open/close/minimize/maximize
- Mouse drag for window movement
- Canvas drawing events
- Scroll events for visualization
- Form submission

## Configuration

### Contact Form
Replace the Web3Forms access key in `src/apps/contact/template.js`:
```html
<input type="hidden" name="access_key" value="YOUR_ACCESS_KEY">
```

Get your free access key at [Web3Forms](https://web3forms.com)

### Customization
- About Me text and skills: `src/apps/about/template.js`
- Experience entries: `src/data/experience.js`
- Projects: `src/data/projects.js`, `src/data/project-details.js`
- Contact information: `src/apps/contact/template.js`

## Environment Notes

- Pure static site — no backend or database required
- Designed for WSL development (localhost forwards to Windows)
- Uses `live-server` for auto-reloading during development
- All icons are SVG with fallbacks

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Server won't start | Run `npm install` first |
| Port 8000 busy | Server picks a free port (check terminal output) |
| Page doesn't reload | Ensure `live-server` is running in terminal |
| Browser can't connect | Verify server is running (`npm run dev`) |

## License

This project is open source and available for personal use.

## Contact

- **Email**: kienp98@gmail.com
- **GitHub**: [@ki3n98](https://github.com/ki3n98)
- **LinkedIn**: [Kien Pham](https://www.linkedin.com/in/kien-t-pham/)

---

*Built with Windows XP nostalgia and modern web technologies*
